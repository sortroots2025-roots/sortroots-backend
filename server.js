console.log("SERVER.JS LOADED");
require('dotenv').config({ path: __dirname + '/.env' });
require('dns').setDefaultResultOrder('ipv4first');

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
dns.setDefaultResultOrder('ipv4first');

const express = require('express');
const connectDB = require('./config/db');
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();

const cors = require("cors");

app.use(
  cors({
    origin: "http://localhost:3000",   // Next.js dev server
    credentials: true,                 // allow cookies + auth headers
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);



// IMPORTANT: Only parse JSON and URL-encoded BEFORE routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

connectDB();

// ROUTES

console.log("AUTH:", require('./routes/authRoutes'));
console.log("PRODUCTS:", require('./routes/productRoutes'));
console.log("CATEGORIES:", require('./routes/categoryRoutes'));
console.log("BANNERS:", require('./routes/bannerRoutes'));
console.log("BLOGS:", require('./routes/blogRoutes'));
console.log("BLOG-CATEGORIES:", require('./routes/blogCategoryRoutes'));
console.log("UPLOAD:", require('./routes/uploadRoutes'));
console.log("ADMIN:", require('./routes/adminRoutes'));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/banners', require('./routes/bannerRoutes'));
app.use("/api/blogs", require("./routes/blogRoutes"));
app.use("/api/blog-categories", require("./routes/blogCategoryRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payments", paymentRoutes);
console.log("ADMIN_EMAIL:", process.env.ADMIN_EMAIL);



const uploadRoutes = require("./routes/uploadRoutes");
app.use("/api/upload", uploadRoutes);

const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
    res.send('Backend is running with MongoDB');
});

app.listen(5000, () => {
    console.log('Server started on port 5000');
});

require("./cron/zohoSync");

console.log("SERVER.JS END");
