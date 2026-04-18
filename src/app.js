require('dotenv').config();
const express = require('express');
const { connectMongo } = require('./config/db');
const { startWorker, startScheduler } = require('./jobs/scrapeJob');
const productRoutes = require('./routes/products');
const alertRoutes = require('./routes/alerts');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(express.json());

app.use('/api/products', productRoutes);
app.use('/api/alerts', alertRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use(errorHandler);

const start = async () => {
  await connectMongo();
  startWorker();
  await startScheduler();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`PriceWatch running on port ${PORT}`));
};

start();