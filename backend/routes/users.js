const express = require('express');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (for permission assignment)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const users = await User.find().select('name email role');
    res.json({
      success: true,
      users
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

