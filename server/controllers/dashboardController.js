const mongoose = require('mongoose');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');

// Turns [{_id:'todo', count:3}] into {todo:3, 'in-progress':0, done:0}.
const toCounts = (rows, keys) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0]));
  rows.forEach((r) => { out[r._id] = r.count; });
  return out;
};

exports.getStats = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.project) match.project = new mongoose.Types.ObjectId(req.query.project);

  const group = (field) => Task.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);

  const [total, overdue, byStatus, byPriority, byAssignee] = await Promise.all([
    Task.countDocuments(match),
    Task.countDocuments({ ...match, status: { $ne: 'done' }, dueDate: { $lt: new Date() } }),
    group('status'),
    group('priority'),
    Task.aggregate([
      { $match: match },
      { $group: { _id: '$assignee', count: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $project: { _id: 0, count: 1, name: { $ifNull: [{ $arrayElemAt: ['$user.name', 0] }, 'Unassigned'] } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const status = toCounts(byStatus, ['todo', 'in-progress', 'done']);
  res.json({
    stats: {
      total,
      overdue,
      completionRate: total ? Math.round((status.done / total) * 100) : 0,
      byStatus: status,
      byPriority: toCounts(byPriority, ['low', 'medium', 'high']),
      byAssignee,
    },
  });
});
