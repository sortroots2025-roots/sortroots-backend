console.log("BLOG CATEGORY ROUTES LOADED");
const express = require("express");
const router = express.Router();
const BlogCategory = require("../models/BlogCategory");

// CREATE CATEGORY
router.post("/", async (req, res) => {
  try {
    const { name } = req.body;
    const slug = name.toLowerCase().replace(/\s+/g, "-");

    const category = await BlogCategory.create({ name, slug });

    res.json({ success: true, category });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET ALL CATEGORIES
router.get("/", async (req, res) => {
  const categories = await BlogCategory.find().sort({ createdAt: -1 });
  res.json(categories);
});

// DELETE CATEGORY
router.delete("/:id", async (req, res) => {
  try {
    await BlogCategory.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Category deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
