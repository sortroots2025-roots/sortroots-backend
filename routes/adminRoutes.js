const express = require('express');
const router = express.Router();

const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

const Product = require('../models/Product');
const User = require('../models/User');

// Admin Dashboard Overview
router.get('/dashboard', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const totalProducts = await Product.countDocuments();
        const totalUsers = await User.countDocuments();

        res.json({
            message: "Admin dashboard data",
            stats: {
                totalProducts,
                totalUsers
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

module.exports = router;
