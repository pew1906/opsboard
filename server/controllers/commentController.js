const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Activity = require('../models/Activity');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/logActivity');

const requireTask = async (id) => {
  if (!(await Task.exists({ _id: id }))) throw new AppError('Task not found', 404);
};

exports.listComments = asyncHandler(async (req, res) => {
  await requireTask(req.params.id);
  const comments = await Comment.find({ task: req.params.id }).populate('author', 'name').sort('createdAt');
  res.json({ comments });
});

exports.addComment = asyncHandler(async (req, res) => {
  await requireTask(req.params.id);
  const comment = await Comment.create({ task: req.params.id, author: req.user._id, text: req.body.text });
  await logActivity(req.params.id, req.user, 'added a comment');
  await comment.populate('author', 'name');
  res.status(201).json({ comment });
});

exports.listActivity = asyncHandler(async (req, res) => {
  await requireTask(req.params.id);
  const activity = await Activity.find({ task: req.params.id }).populate('user', 'name').sort('-createdAt');
  res.json({ activity });
});
