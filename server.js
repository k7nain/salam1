const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid'); // We will install this

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Database Setup
const dbPath = path.resolve(__dirname, 'trackflow.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');

        // Create Users Table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )`);

        // Create Transactions Table
        db.run(`CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY,
            userId TEXT NOT NULL,
            type TEXT NOT NULL,
            amount REAL NOT NULL,
            description TEXT,
            date TEXT NOT NULL,
            FOREIGN KEY (userId) REFERENCES users (id)
        )`);
    }
});

// =======================
// API ENDPOINTS
// =======================

// User Registration
app.post('/api/register', (req, res) => {
    const { name, email, password } = req.body;
    const id = uuidv4();

    db.run(
        `INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)`,
        [id, name, email, password],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(400).json({ error: 'Email already exists' });
                }
                return res.status(500).json({ error: err.message });
            }
            res.status(201).json({ id, name, email });
        }
    );
});

// User Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    db.get(
        `SELECT id, name, email FROM users WHERE email = ? AND password = ?`,
        [email, password],
        (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(401).json({ error: 'Invalid email or password' });

            res.json(row);
        }
    );
});

// Get User's Transactions
app.get('/api/transactions/:userId', (req, res) => {
    const userId = req.params.userId;

    db.all(
        `SELECT * FROM transactions WHERE userId = ? ORDER BY date DESC`,
        [userId],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        }
    );
});

// Add a Transaction
app.post('/api/transactions', (req, res) => {
    const { userId, type, amount, description, date } = req.body;
    const id = uuidv4();

    db.run(
        `INSERT INTO transactions (id, userId, type, amount, description, date) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, userId, type, amount, description, date],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.status(201).json({ id, userId, type, amount, description, date });
        }
    );
});

// Delete a Transaction
app.delete('/api/transactions/:id', (req, res) => {
    const id = req.params.id;

    db.run(
        `DELETE FROM transactions WHERE id = ?`,
        [id],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            if (this.changes === 0) return res.status(404).json({ error: 'Transaction not found' });

            res.json({ message: 'Transaction deleted successfully', id });
        }
    );
});

// Starting server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
