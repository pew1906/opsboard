const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const canEdit = (project, user) =>
  user.role === 'admin' || project.createdBy.equals(user._id);

exports.listProjects = asyncHandler(async (_req, res) => {
  const projects = await Project.find().populate('createdBy', 'name').sort('-createdAt');
  res.json({ projects });
});

exports.getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate('createdBy', 'name');
  if (!project) throw new AppError('Project not found', 404);
  res.json({ project });
});

exports.createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const project = await Project.create({ name, description, createdBy: req.user._id });
  res.status(201).json({ project });
});

exports.updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found', 404);
  if (!canEdit(project, req.user)) throw new AppError('Only the creator or an admin can edit this project', 403);

  if (req.body.name !== undefined) project.name = req.body.name;
  if (req.body.description !== undefined) project.description = req.body.description;
  await project.save();
  res.json({ project });
});

// Admin only (enforced in the route). Also removes everything that belonged to the project.
exports.deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found', 404);

  const taskIds = (await Task.find({ project: project._id }).select('_id')).map((t) => t._id);
  await Promise.all([
    Comment.deleteMany({ task: { $in: taskIds } }),
    Activity.deleteMany({ task: { $in: taskIds } }),
    Task.deleteMany({ project: project._id }),
  ]);
  await project.deleteOne();
  res.json({ message: 'Project deleted' });
});
