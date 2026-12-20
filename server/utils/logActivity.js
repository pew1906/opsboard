const Activity = require('../models/Activity');

// One place to record "who did what to which task". Called from the task and comment controllers.
module.exports = (task, user, action) =>
  Activity.create({ task: task._id || task, user: user._id || user, action });
