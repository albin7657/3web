const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const taskRoutes = require('./routes/tasks');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check - used by Docker, Kubernetes and the CI tests
app.get('/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.status(200).json({
    status: 'ok',
    app: 'TaskFlow',
    version: process.env.APP_VERSION || require('../package.json').version,
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    uptime: Math.round(process.uptime())
  });
});

app.use('/api/tasks', taskRoutes);

// 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Generic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

module.exports = app;
