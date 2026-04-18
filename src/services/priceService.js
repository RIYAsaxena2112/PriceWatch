const Product = require('../models/Product');
const PriceSnapshot = require('../models/PriceSnapshot');
const Alert = require('../models/Alert');
const { redisClient } = require('../config/db');
const { scrapePrice } = require('./scraperService');

const REDIS_TTL = 60 * 60; // 1 hour
const DROP_THRESHOLD = parseFloat(process.env.PRICE_DROP_THRESHOLD_PERCENT) || 5;

const cacheKey = (productId) => `price:latest:${productId}`;

const processProduct = async (productId) => {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) return;

  const newPrice = await scrapePrice(product.url, product.selector);

  // Save snapshot
  await PriceSnapshot.create({ productId, price: newPrice });

  // Check for price drop vs current
  if (product.currentPrice !== null) {
    const drop = ((product.currentPrice - newPrice) / product.currentPrice) * 100;
    if (drop >= DROP_THRESHOLD) {
      await Alert.create({
        productId,
        previousPrice: product.currentPrice,
        newPrice,
        dropPercent: parseFloat(drop.toFixed(2)),
      });
      console.log(`[ALERT] ${product.name}: price dropped ${drop.toFixed(2)}% — ₹${product.currentPrice} → ₹${newPrice}`);
    }
  }

  // Update current price in DB
  product.currentPrice = newPrice;
  await product.save();

  // Update Redis cache
  await redisClient.set(cacheKey(productId), JSON.stringify({ price: newPrice, updatedAt: new Date() }), 'EX', REDIS_TTL);

  console.log(`[SCRAPED] ${product.name}: ₹${newPrice}`);
  return newPrice;
};

const getLatestPrice = async (productId) => {
  // Redis-first, MongoDB fallback
  const cached = await redisClient.get(cacheKey(productId));
  if (cached) return { source: 'cache', ...JSON.parse(cached) };

  const product = await Product.findById(productId).select('currentPrice');
  if (!product) return null;

  return { source: 'db', price: product.currentPrice, updatedAt: null };
};

const getPriceHistory = async (productId, days = 7) => {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return PriceSnapshot.find({ productId, scrapedAt: { $gte: since } })
    .sort({ scrapedAt: 1 })
    .select('price scrapedAt -_id');
};

module.exports = { processProduct, getLatestPrice, getPriceHistory };