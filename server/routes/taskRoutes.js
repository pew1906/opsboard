const router = require('express').Router();
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const tasks = require('../controllers/taskController');
const comments = require('../controllers/commentController');

const STATUSES = ['todo', 'in-progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

const idRule = param('id').isMongoId().withMessage('Invalid task id');
const optionalFields = [
  body('priority').optional().isIn(PRIORITIES).withMessage('Priority must be low, medium or high'),
  body('status').optional().isIn(STATUSES).withMessage('Status must be todo, in-progress or done'),
  body('assignee').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid assignee'),
  body('dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Due date must be a valid date'),
];

router.use(protect);

router.route('/')
  .get(
    [
      query('project').optional().isMongoId().withMessage('Invalid project id'),
      query('status').optional().isIn(STATUSES).withMessage('Invalid status filter'),
      query('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority filter'),
      query('overdue').optional().isIn(['true', 'false']).withMessage('overdue must be true or false'),
    ],
    validate,
    tasks.listTasks
  )
  .post(
    [
      body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }).withMessage('Title must be 120 characters or fewer'),
      body('project').isMongoId().withMessage('A valid project is required'),
      ...optionalFields,
    ],
    validate,
    tasks.createTask
  );

router.route('/:id')
  .get([idRule], validate, tasks.getTask)
  .put([idRule, body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'), ...optionalFields], validate, tasks.updateTask)
  .delete([idRule], validate, tasks.deleteTask);

router.patch(
  '/:id/status',
  [idRule, body('status').isIn(STATUSES).withMessage('Status must be todo, in-progress or done')],
  validate,
  tasks.updateStatus
);

router.route('/:id/comments')
  .get([idRule], validate, comments.listComments)
  .post([idRule, body('text').trim().notEmpty().withMessage('Comment cannot be empty')], validate, comments.addComment);

router.get('/:id/activity', [idRule], validate, comments.listActivity);

module.exports = router;
