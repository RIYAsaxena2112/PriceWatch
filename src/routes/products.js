const router = require('express').Router();
const Product = require('../models/Product');
const { getLatestPrice, getPriceHistory } = require('../services/priceService');
const { enqueueAllProducts, scrapeQueue } = require('../jobs/scrapeJob');

// POST /api/products — add a product to track
router.post('/', async (req, res) => {
  try {
    const { name, url, selector, currency } = req.body;
    if (!name || !url || !selector) return res.status(400).json({ error: 'name, url, selector are required' });

    const product = await Product.create({ name, url, selector, currency });
    res.status(201).json({ message: 'Product added', product });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Product with this URL already exists' });
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products — list all tracked products
router.get('/', async (req, res) => {
  const products = await Product.find().select('-__v');
  res.json(products);
});

// GET /api/products/:id/price — latest price (Redis-first)
router.get('/:id/price', async (req, res) => {
  try {
    const result = await getLatestPrice(req.params.id);
    if (!result) return res.status(404).json({ error: 'Product not found' });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/products/:id/history?days=7 — time-series price data
router.get('/:id/history', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const history = await getPriceHistory(req.params.id, days);
    res.json({ productId: req.params.id, days, count: history.length, history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products/scrape-now — manually trigger scrape
router.post('/scrape-now', async (req, res) => {
  try {
    await enqueueAllProducts();
    res.json({ message: 'Scrape jobs enqueued for all active products' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;