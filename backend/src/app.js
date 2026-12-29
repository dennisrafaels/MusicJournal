const path = require('node:path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./openapi.json');
const albumRoutes = require('./routes/album.routes');
const authRoutes = require('./routes/auth.routes');
const healthRoutes = require('./routes/health');
const reviewRoutes = require('./routes/review.routes');


const app = express();

app.use('/api', cors({
  origin: process.env.FRONTEND_ORIGIN || false,
}));


app.use('/api/auth', authRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/health', healthRoutes);
app.use('/api', reviewRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});
app.use(express.static(path.resolve(__dirname, '../../web')));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));

module.exports = app;
