const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-change-in-production';

// Important: Allow the frontend to talk to the backend and send cookies
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5500', // Update this to your Cloudflare URL later
    credentials: true 
}));
app.use(express.json());
app.use(cookieParser());

// Database Connection Pool
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Required for Neon
});

// Middleware: The "Bouncer"
function requireAuth(req, res, next) {
    const token = req.cookies.auth_token;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // Attach user ID to the request
        next();
    } catch (err) {
        res.status(401).json({ error: "Invalid token" });
    }
}

// --- ROUTES ---

// 1. Sign Up
app.post('/api/signup', async (req, res) => {
    try {
        const { email, password } = req.body;
        const hash = await bcrypt.hash(password, 10); // Hash password
        
        const result = await pool.query(
            'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id',
            [email, hash]
        );
        res.status(201).json({ message: "User created!" });
    } catch (err) {
        res.status(400).json({ error: "Email already exists or invalid data." });
    }
});

// 2. Log In
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        const user = result.rows[0];

        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        // Create JWT and store it in an HTTP-Only cookie
        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1d' });
        res.cookie('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // Must be true on HTTPS
            sameSite: 'none', // Needed for cross-domain cookies
            maxAge: 24 * 60 * 60 * 1000 // 1 day
        });

        res.json({ message: "Logged in successfully" });
    } catch (err) {
        res.status(500).json({ error: "Server error" });
    }
});

// 3. Log Out
app.post('/api/logout', (req, res) => {
    res.clearCookie('auth_token', { httpOnly: true, secure: true, sameSite: 'none' });
    res.json({ message: "Logged out" });
});

// 4. Calculate & Save (Protected Route)
app.post('/api/calculate', requireAuth, async (req, res) => {
    try {
        const { players, length, width } = req.body;

        // The Secret Math
        const totalArea = length * width;
        const areaPerPlayer = totalArea / players;

        // Save to Database securely
        await pool.query(
            `INSERT INTO calculations (user_id, players, pitch_length, pitch_width, total_area, area_per_player) 
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [req.user.userId, players, length, width, totalArea, areaPerPlayer]
        );

        res.json({
            message: "Calculated and saved!",
            results: { totalArea, areaPerPlayer }
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to calculate or save." });
    }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));