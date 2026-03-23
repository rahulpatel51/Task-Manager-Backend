const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "taskflow_db",
  password: "Rahul@#12345",
  port: 5000,
});

module.exports = pool;