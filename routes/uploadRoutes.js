const express = require("express");
const router = express.Router();

const upload = require("../middleware/s3Upload");
const Image = require("../models/Image");

// ⭐ GET ALL UPLOADED FILES
router.get("/", async (req, res) => {
  try {
    const files = await Image.find().sort({ createdAt: -1 });
    res.json(files);
  } catch (err) {
    console.error("UPLOAD GET ERROR:", err);
    res.status(500).json({ success: false, error: "Failed to load files" });
  }
});

// ⭐ UPLOAD NEW FILE
router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file uploaded" });
    }

    const saved = await Image.create({
      url: req.file.location,
      originalName: req.file.originalname,
      key: req.file.key
    });

    res.json({
      success: true,
      message: "File uploaded successfully",
      url: saved.url,
      id: saved._id
    });

  } catch (err) {
    console.error("UPLOAD ERROR:", err);
    res.status(500).json({ success: false, error: "Upload failed" });
  }
});

// ⭐ DELETE FILE
router.delete("/:id", async (req, res) => {
  try {
    const file = await Image.findById(req.params.id);

    if (!file) {
      return res.status(404).json({ success: false, message: "File not found" });
    }

    await Image.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: "File deleted successfully" });

  } catch (err) {
    console.error("UPLOAD DELETE ERROR:", err);
    res.status(500).json({ success: false, error: "Delete failed" });
  }
});

module.exports = router;
