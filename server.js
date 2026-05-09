const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = 3001;

// More permissive CORS for development
app.use(cors({
    origin: ['http://localhost:3001', 'http://127.0.0.1:3001'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

app.use(express.json());
app.use(cookieParser());

// Serve static files from frontend folder
const frontendPath = path.join(__dirname, '../../frontend');
console.log('📁 Serving static files from:', frontendPath);
app.use(express.static(frontendPath));

// API routes
const studentRoutes = require('./students');
const authRoutes = require('./auth');

app.use('/api/students', studentRoutes);
app.use('/api/auth', authRoutes);

// Handle preflight requests
app.options('*', cors());

// Handle all other routes - serve index.html for SPA
app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📁 Frontend: http://localhost:${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api/students`);
    console.log(`🔐 Auth API: http://localhost:${PORT}/api/auth`);
});