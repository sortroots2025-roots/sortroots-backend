const express = require('express');
const router = express.Router();

const upload = require("../middleware/s3Upload");
const Category = require('../models/Category');
const Product = require('../models/Product');   // ⭐ FIXED: Correct import

const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

/* ============================
   CREATE CATEGORY (FIXED + NORMALIZED)
   ============================ */
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        let { name, imageId, imageUrl } = req.body;

        if (!name || name.trim() === "") {
            return res.status(400).json({ message: "Category name is required" });
        }

        // ⭐ Normalize name (Title Case)
        name = name
            .trim()
            .toLowerCase()
            .split(" ")
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");

        // ⭐ Generate clean slug
        const slug = name.toLowerCase().replace(/\s+/g, "-");

        // ⭐ Check if category already exists
        const exists = await Category.findOne({ name });
        if (exists) {
            return res.json({ message: "Category already exists", category: exists });
        }

        const category = new Category({
            name,
            slug,
            imageId: imageId || null,
            imageUrl: imageUrl || null
        });

        await category.save();

        res.json({
            message: "Category created",
            category
        });

    } catch (error) {
        console.log("CATEGORY ERROR (CREATE):", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});


/* ============================
   GET ALL CATEGORIES
   ============================ */
router.get('/', async (req, res) => {
    try {
        const categories = await Category.find().sort({ name: 1 });
        res.json(categories);
    } catch (error) {
        console.log("CATEGORY ERROR (GET):", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});


/* ============================
   UPDATE CATEGORY
   ============================ */
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { name, imageId, imageUrl } = req.body;

        const slug = name ? name.toLowerCase().replace(/\s+/g, "-") : undefined;

        const updated = await Category.findByIdAndUpdate(
            req.params.id,
            {
                ...(name && { name }),
                ...(slug && { slug }),
                ...(imageId && { imageId }),
                ...(imageUrl && { imageUrl })
            },
            { new: true }
        );

        res.json({
            message: "Category updated",
            category: updated
        });

    } catch (error) {
        console.log("CATEGORY ERROR (UPDATE):", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});


/* ============================
   UPLOAD CATEGORY IMAGE
   ============================ */
router.post(
  "/upload-image",
  authMiddleware,
  adminMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      res.json({
        success: true,
        imageId: req.file.key,
        imageUrl: req.file.location
      });
    } catch (error) {
      res.status(500).json({ message: "Image upload failed", error: error.message });
    }
  }
);


/* ============================
   UPDATE CATEGORY IMAGE
   ============================ */
router.put(
  "/update-image/:id",
  authMiddleware,
  adminMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      const updated = await Category.findByIdAndUpdate(
        req.params.id,
        {
          imageId: req.file.key,
          imageUrl: req.file.location
        },
        { returnDocument: "after" }
      );

      res.json({ message: "Category image updated", category: updated });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);


/* ============================
   DELETE CATEGORY (FIXED)
   ============================ */
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({ message: "Category not found" });
        }

        // ⭐ FIXED PROTECTION: Prevent deleting "Shop Ready"
        if (category.name === "Shop Ready") {
            return res.status(400).json({
                message: "This category cannot be deleted."
            });
        }

        // ⭐ Prevent deleting category if products exist
        const productsInCategory = await Product.find({ category: category._id });

        if (productsInCategory.length > 0) {
            return res.status(400).json({
                message: "Cannot delete category with products. Remove or reassign products first."
            });
        }

        await Category.findByIdAndDelete(req.params.id);

        res.json({
            message: "Category deleted"
        });

    } catch (error) {
        console.log("CATEGORY ERROR (DELETE):", error);
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});


module.exports = router;
