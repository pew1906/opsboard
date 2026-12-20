const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/logActivity');

const POPULATE = [
  { path: 'assignee', select: 'name email' },
  { path: 'createdBy', select: 'name' },
];

// Admins, the creator and the assignee may change a task.
const canModify = (task, user) =>
  user.role === 'admin' ||
  task.createdBy.equals(user._id) ||
  (task.assignee && task.assignee.equals(user._id));

const canDelete = (task, user) => user.role === 'admin' || task.createdBy.equals(user._id);

const assertUserExists = async (id) => {
  if (id && !(await User.exists({ _id: id }))) throw new AppError('Assignee does not exist', 400);
};

exports.listTasks = asyncHandler(async (req, res) => {
  const { project, status, priority, assignee, overdue } = req.query;
  const filter = {};
  if (project) filter.project = project;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignee) filter.assignee = assignee === 'me' ? req.user._id : assignee;

  // overdue=true: only tasks whose dueDate has passed and which are not done.
  // Any explicit status filter is kept; the "not done" condition is added separately.
  if (overdue === 'true') {
    filter.dueDate = { $lt: new Date() };
    filter.$and = [{ status: { $ne: 'done' } }];
  }

  const tasks = await Task.find(filter).populate(POPULATE).sort('-createdAt');
  res.json({ tasks });
});

exports.getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw new AppError('Task not found', 404);
  res.json({ task });
});

exports.createTask = asyncHandler(async (req, res) => {
  const { title, description, project, assignee, priority, status, dueDate } = req.body;

  if (!(await Project.exists({ _id: project }))) throw new AppError('Project not found', 404);
  await assertUserExists(assignee);

  const task = await Task.create({
    title, description, project, priority, status,
    assignee: assignee || null,
    dueDate: dueDate || null,
    createdBy: req.user._id,
  });

  await logActivity(task, req.user, 'created this task');
  if (task.assignee) {
    const who = await User.findById(task.assignee).select('name');
    await logActivity(task, req.user, `assigned it to ${who.name}`);
  }

  await task.populate(POPULATE);
  res.status(201).json({ task });
});

// Shared by PUT and PATCH /status. Records one activity entry per meaningful change.
const applyChanges = async (task, changes, user) => {
  const log = [];

  if (changes.status !== undefined && changes.status !== task.status) {
    log.push(`moved it from ${task.status} to ${changes.status}`);
    task.status = changes.status;
  }
  if (changes.priority !== undefined && changes.priority !== task.priority) {
    log.push(`changed priority from ${task.priority} to ${changes.priority}`);
    task.priority = changes.priority;
  }
  if (changes.assignee !== undefined) {
    const next = changes.assignee || null;
    const prev = task.assignee ? String(task.assignee) : null;
    if (String(next) !== String(prev)) {
      await assertUserExists(next);
      const who = next ? (await User.findById(next).select('name')).name : null;
      log.push(who ? `assigned it to ${who}` : 'removed the assignee');
      task.assignee = next;
    }
  }
  if (changes.title !== undefined && changes.title !== task.title) {
    log.push('renamed the task');
    task.title = changes.title;
  }
  if (changes.description !== undefined) task.description = changes.description;
  if (changes.dueDate !== undefined) task.dueDate = changes.dueDate || null;

  await task.save();
  for (const action of log) await logActivity(task, user, action);
  await task.populate(POPULATE);
};

exports.updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError('Task not found', 404);
  if (!canModify(task, req.user)) throw new AppError('You can only edit tasks you created or are assigned to', 403);

  await applyChanges(task, req.body, req.user);
  res.json({ task });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError('Task not found', 404);
  if (!canModify(task, req.user)) throw new AppError('You can only move tasks you created or are assigned to', 403);

  await applyChanges(task, { status: req.body.status }, req.user);
  res.json({ task });
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError('Task not found', 404);
  if (!canDelete(task, req.user)) throw new AppError('Only the creator or an admin can delete this task', 403);

  await Promise.all([
    Comment.deleteMany({ task: task._id }),
    Activity.deleteMany({ task: task._id }),
    task.deleteOne(),
  ]);
  res.json({ message: 'Task deleted' });
});
