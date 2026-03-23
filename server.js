const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const taskRoutes = require('./routes/tasks');
const pool = require('./db');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "http://localhost:5500",
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/tasks', taskRoutes);

// Socket.io connection handling
let connectedUsers = 0;

io.on('connection', (socket) => {
    connectedUsers++;
    console.log(`🟢 New client connected. Total users: ${connectedUsers}`);
    
    // Send welcome message
    socket.emit('welcome', { 
        message: 'Connected to TaskFlow Pro real-time server',
        timestamp: new Date().toISOString()
    });
    
    // Broadcast updated user count to all clients
    io.emit('users-count', { count: connectedUsers });
    
    // Handle task updates from clients
    socket.on('task-update', (update) => {
        console.log(`📡 Task update received: ${update.action}`);
        // Broadcast to all other clients
        socket.broadcast.emit('tasks-update', update);
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
        connectedUsers--;
        console.log(`🔴 Client disconnected. Total users: ${connectedUsers}`);
        io.emit('users-count', { count: connectedUsers });
    });
});

// Database connection test
pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Database connection failed:', err.stack);
    } else {
        console.log('✅ Database connected successfully');
        release();
    }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📡 Socket.io ready for real-time connections`);
});