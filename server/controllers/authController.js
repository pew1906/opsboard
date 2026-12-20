const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// The first account ever created becomes the admin; everyone after is a member.
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const isFirstUser = (await User.countDocuments()) === 0;
  const user = await User.create({ name, email, password, role: isFirstUser ? 'admin' : 'member' });
  res.status(201).json({ token: signToken(user._id), user });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Incorrect email or password', 401);
  }
  res.json({ token: signToken(user._id), user });
});

exports.me = (req, res) => res.json({ user: req.user });

// Used for the "assign to" dropdown.
exports.listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select('name email role').sort('name');
  res.json({ users });
});
