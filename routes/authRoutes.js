const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/update-password', authController.updatePassword);

router.get('/dashboard', authMiddleware, adminMiddleware, authController.adminDashboard);



router.get('/admin-test', authMiddleware, adminMiddleware, (req, res) => {
    res.json({ message: "Admin middleware is working!" });
});

module.exports = router;
