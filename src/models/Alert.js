const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  previousPrice: { type: Number, required: true },
  newPrice: { type: Number, required: true },
  dropPercent: { type: Number, required: true },
  triggeredAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Alert', alertSchema);