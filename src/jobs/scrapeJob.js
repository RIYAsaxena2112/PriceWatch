const { Queue, Worker, QueueScheduler } = require('bullmq');
const { redisClient } = require('../config/db');
const { processProduct } = require('../services/priceService');
const Product = require('../models/Product');

const connection = { host: process.env.REDIS_HOST || 'localhost', port: parseInt(process.env.REDIS_PORT) || 6379 };

const scrapeQueue = new Queue('scrape', { connection });

// Worker — processes each scrape job
const startWorker = () => {
  const worker = new Worker('scrape', async (job) => {
    const { productId } = job.data;
    console.log(`[JOB] Scraping productId: ${productId}`);
    await processProduct(productId);
  }, { connection, concurrency: 3 });

  worker.on('completed', (job) => console.log(`[JOB DONE] ${job.id}`));
  worker.on('failed', (job, err) => console.error(`[JOB FAILED] ${job.id}: ${err.message}`));

  return worker;
};

// Enqueue all active products for scraping
const enqueueAllProducts = async () => {
  const products = await Product.find({ isActive: true }).select('_id name');
  for (const product of products) {
    await scrapeQueue.add(
      'scrape-product',
      { productId: product._id.toString() },
      { attempts: 3, backoff: { type: 'exponential', delay: 5000 } }
    );
    console.log(`[ENQUEUED] ${product.name}`);
  }
};

// Schedule recurring scrape — every N hours
const startScheduler = async () => {
  const intervalHours = parseInt(process.env.SCRAPE_INTERVAL_HOURS) || 1;
  const repeatMs = intervalHours * 60 * 60 * 1000;

  // Trigger immediately on boot, then repeat
  await enqueueAllProducts();

  setInterval(async () => {
    console.log('[SCHEDULER] Triggering scheduled scrape...');
    await enqueueAllProducts();
  }, repeatMs);

  console.log(`[SCHEDULER] Scrape scheduled every ${intervalHours}h`);
};

module.exports = { scrapeQueue, startWorker, startScheduler, enqueueAllProducts };