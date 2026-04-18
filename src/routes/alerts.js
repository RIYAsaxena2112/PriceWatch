const router = require('express').Router();
const Alert = require('../models/Alert');

// GET /api/alerts — all alerts, newest first
router.get('/', async (req, res) => {
  try {
    const { productId, limit = 20 } = req.query;
    const filter = productId ? { productId } : {};
    const alerts = await Alert.find(filter)
      .sort({ triggeredAt: -1 })
      .limit(parseInt(limit))
      .populate('productId', 'name url');
    res.json({ count: alerts.length, alerts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;