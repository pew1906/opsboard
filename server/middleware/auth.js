const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Requires "Authorization: Bearer <token>". Attaches the user to req.user.
exports.protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  if (!token) throw new AppError('Please log in to continue', 401);

  const decoded = jwt.verify(token, process.env.JWT_SECRET); // throws on invalid/expired
  const user = await User.findById(decoded.id);
  if (!user) throw new AppError('This account no longer exists', 401);

  req.user = user;
  next();
});

// Role gate, e.g. restrictTo('admin').
exports.restrictTo = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to do that', 403));
  }
  next();
};
