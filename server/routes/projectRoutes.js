const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo } = require('../middleware/auth');
const c = require('../controllers/projectController');

const idRule = param('id').isMongoId().withMessage('Invalid project id');

router.use(protect);

router.route('/')
  .get(c.listProjects)
  .post([body('name').trim().notEmpty().withMessage('Project name is required')], validate, c.createProject);

router.route('/:id')
  .get([idRule], validate, c.getProject)
  .put([idRule, body('name').optional().trim().notEmpty().withMessage('Project name cannot be empty')], validate, c.updateProject)
  .delete([idRule], validate, restrictTo('admin'), c.deleteProject);

module.exports = router;
