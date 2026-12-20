const router = require('express').Router();
const { query } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { getStats } = require('../controllers/dashboardController');

router.get(
  '/stats',
  protect,
  [query('project').optional().isMongoId().withMessage('Invalid project id')],
  validate,
  getStats
);

module.exports = router;
