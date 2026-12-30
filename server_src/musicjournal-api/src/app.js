const fs = require('node:fs');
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

const allowedOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : ['http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:3000'];

app.use('/api', cors({
  origin: allowedOrigins,
}));


app.use('/api/auth', authRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/health', healthRoutes);
app.use('/api', reviewRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));

const frontendDist = path.resolve(__dirname, '../../../web_src/musicjournal-web/dist');
const staticDir = fs.existsSync(frontendDist)
  ? frontendDist
  : path.resolve(__dirname, '../../../web');
app.use(express.static(staticDir));

module.exports = app;
