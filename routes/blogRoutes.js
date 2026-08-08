// routes/blogRoutes.js
const express = require("express");
const router = express.Router();
const Blog = require("../models/Blog");

const upload = require("../middleware/s3Upload"); 
const aws = require("aws-sdk");

// AWS SDK v2 S3 client
const s3 = new aws.S3();

/* ----------------------------------------------------
   CREATE BLOG
---------------------------------------------------- */
router.post("/", upload.single("file"), async (req, res) => {
  try {
    const { title, content, youtubeUrl, category, featured } = req.body;

    const slug = title.toLowerCase().replace(/\s+/g, "-");

    const blog = await Blog.create({
      title,
      slug,
      content,
      author: "Admin",
      category: category || null,
      youtubeUrl: youtubeUrl || "",
      featured: featured === "true" || featured === true,
      imageUrl: req.file?.location,
      imageKey: req.file?.key
    });

    res.json({
      success: true,
      blog
    });

  } catch (err) {
    console.error("BLOG CREATE ERROR:", err);
    res.status(500).json({ success: false, message: "Blog creation failed" });
  }
});

/* ----------------------------------------------------
   GET ALL BLOGS
---------------------------------------------------- */
router.get("/", async (req, res) => {
  const blogs = await Blog.find().sort({ createdAt: -1 });
  res.json(blogs);
});

/* ----------------------------------------------------
   GET BLOG BY ID (Admin Edit)
---------------------------------------------------- */
router.get("/id/:id", async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ message: "Blog not found" });
  res.json(blog);
});

/* ----------------------------------------------------
   GET BLOG BY SLUG (SEO Detail Page)
---------------------------------------------------- */
router.get("/slug/:slug", async (req, res) => {
  const blog = await Blog.findOne({ slug: req.params.slug });
  if (!blog) return res.status(404).json({ message: "Blog not found" });
  res.json(blog);
});

/* ----------------------------------------------------
   UPDATE BLOG
---------------------------------------------------- */
router.put("/:id", upload.single("file"), async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: "Blog not found" });
    }

    // If new image uploaded → delete old one from S3
    if (req.file) {
      if (blog.imageKey) {
        try {
          await s3.deleteObject({
            Bucket: process.env.AWS_S3_BUCKET,
            Key: blog.imageKey
          }).promise();
        } catch (err) {
          console.log("S3 DELETE ERROR:", err);
        }
      }

      blog.imageUrl = req.file.location;
      blog.imageKey = req.file.key;
    }

    // Update text fields
    if (req.body.title) {
      blog.title = req.body.title;
      blog.slug = req.body.title.toLowerCase().replace(/\s+/g, "-");
    }

    if (req.body.content) blog.content = req.body.content;
    if (req.body.youtubeUrl) blog.youtubeUrl = req.body.youtubeUrl;
    if (req.body.category) blog.category = req.body.category;

    if (req.body.featured !== undefined) {
      blog.featured = req.body.featured === "true" || req.body.featured === true;
    }

    await blog.save();

    res.json({
      success: true,
      message: "Blog updated successfully",
      blog
    });

  } catch (err) {
    console.error("BLOG UPDATE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
});

/* ----------------------------------------------------
   DELETE BLOG
---------------------------------------------------- */
router.delete("/:id", async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: "Blog not found" });
    }

    // Delete image from S3
    if (blog.imageKey) {
      try {
        await s3.deleteObject({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: blog.imageKey
        }).promise();
      } catch (err) {
        console.log("S3 DELETE ERROR:", err);
      }
    }

    await Blog.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Blog deleted successfully"
    });

  } catch (err) {
    console.error("BLOG DELETE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
});

module.exports = router;
