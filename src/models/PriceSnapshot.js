const mongoose = require('mongoose');

const priceSnapshotSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  price: { type: Number, required: true },
  scrapedAt: { type: Date, default: Date.now },
});

// TTL index — auto-delete snapshots older than 90 days
priceSnapshotSchema.index({ scrapedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

module.exports = mongoose.model('PriceSnapshot', priceSnapshotSchema);