const express = require('express');
const router = express.Router();
const pool = require('../db');

// Format date
const formatDate = (date) => {
    if (!date) return null;
    return new Date(date).toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

// GET all tasks
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM tasks ORDER BY id DESC');
        
        const tasks = result.rows.map(task => ({
            ...task,
            createdatformatted: formatDate(task.created_at),
            completedatformatted: formatDate(task.completed_at)
        }));
        
        res.json(tasks);
    } catch (err) {
        console.error('Error fetching tasks:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET single task
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM tasks WHERE id = $1',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Task not found' });
        }
        
        const task = result.rows[0];
        
        res.json({
            ...task,
            createdatformatted: formatDate(task.created_at),
            completedatformatted: formatDate(task.completed_at)
        });
        
    } catch (err) {
        console.error('Error fetching task:', err);
        res.status(500).json({ error: err.message });
    }
});

// CREATE task
router.post('/', async (req, res) => {
    try {
        const { text, priority = 'medium' } = req.body;
        
        if (!text || text.trim() === '') {
            return res.status(400).json({ message: 'Task text required' });
        }
        
        const result = await pool.query(
            `INSERT INTO tasks (text, priority) 
             VALUES ($1, $2) 
             RETURNING *`,
            [text.trim(), priority]
        );
        
        const task = result.rows[0];
        
        res.status(201).json({
            ...task,
            createdatformatted: formatDate(task.created_at),
            completedatformatted: null
        });
        
    } catch (err) {
        console.error('Error creating task:', err);
        res.status(500).json({ error: err.message });
    }
});

// UPDATE task
router.put('/:id', async (req, res) => {
    try {
        const { text, completed, priority } = req.body;
        
        // Build dynamic update query
        let updates = [];
        let values = [];
        let paramCount = 1;
        
        if (text !== undefined) {
            updates.push(`text = $${paramCount++}`);
            values.push(text.trim());
        }
        if (completed !== undefined) {
            updates.push(`completed = $${paramCount++}`);
            values.push(completed);
            updates.push(`completed_at = CASE WHEN $${paramCount - 1} = true THEN CURRENT_TIMESTAMP ELSE NULL END`);
        }
        if (priority !== undefined) {
            updates.push(`priority = $${paramCount++}`);
            values.push(priority);
        }
        
        updates.push(`updated_at = CURRENT_TIMESTAMP`);
        
        values.push(req.params.id);
        
        const query = `
            UPDATE tasks 
            SET ${updates.join(', ')}
            WHERE id = $${paramCount}
            RETURNING *
        `;
        
        const result = await pool.query(query, values);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Task not found' });
        }
        
        const task = result.rows[0];
        
        res.json({
            ...task,
            createdatformatted: formatDate(task.created_at),
            completedatformatted: formatDate(task.completed_at)
        });
        
    } catch (err) {
        console.error('Error updating task:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE task
router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM tasks WHERE id = $1 RETURNING *',
            [req.params.id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Task not found' });
        }
        
        res.json({ message: 'Task deleted successfully' });
        
    } catch (err) {
        console.error('Error deleting task:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE ALL tasks
router.delete('/', async (req, res) => {
    try {
        await pool.query('DELETE FROM tasks');
        res.json({ message: 'All tasks deleted successfully' });
    } catch (err) {
        console.error('Error deleting all tasks:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;