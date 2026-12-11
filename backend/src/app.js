const path = require('node:path');
const express = require('express');
const healthRoutes = require('./routes/health');

const app = express();

app.use('/api/health', healthRoutes);
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});
app.use(express.static(path.resolve(__dirname, '../../web')));

module.exports = app;
