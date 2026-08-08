const express = require("express");
const router = express.Router();

const Banner = require("../models/Banner");
const Product = require("../models/Product");
const Category = require("../models/Category");
const upload = require("../middleware/s3Upload");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");

/* ============================
   CREATE BANNER
   ============================ */
router.post("/", authMiddleware, adminMiddleware, upload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Image is required" });
        }

        // Find category
        const categoryDoc = await Category.findOne({ name: req.body.category });
        if (!categoryDoc) {
            return res.status(400).json({ message: "Category not found" });
        }

        const banner = new Banner({
            title: req.body.title,
            subtitle: req.body.subtitle,
            buttonText: req.body.buttonText || null,
            category: req.body.category,
            discount: Number(req.body.discount),
            type: req.body.type,       // hero or promo
            page: req.body.page,       // ⭐ home or gallery
            active: req.body.active === "true" || req.body.active === true,
            imageId: req.file.key,
            imageUrl: req.file.location
        });

        await banner.save();

        // Apply sale to products in this category
        await Product.updateMany(
            { category: categoryDoc._id },
            {
                sale: true,
                discount: banner.discount,
                saleCategory: banner.category
            }
        );

        res.json({ message: "Banner created and products updated for sale", banner });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

/* ============================
   UPDATE BANNER (NO IMAGE)
   ============================ */
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const categoryDoc = await Category.findOne({ name: req.body.category });
        if (!categoryDoc) {
            return res.status(400).json({ message: "Category not found" });
        }

        const updated = await Banner.findByIdAndUpdate(
            req.params.id,
            {
                title: req.body.title,
                subtitle: req.body.subtitle,
                buttonText: req.body.buttonText,
                category: req.body.category,
                discount: Number(req.body.discount),
                type: req.body.type,
                page: req.body.page,   // ⭐ NEW
                active: req.body.active === "true" || req.body.active === true
            },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ message: "Banner not found" });
        }

        // Update products for new category/discount
        await Product.updateMany(
            { category: categoryDoc._id },
            {
                sale: true,
                discount: updated.discount,
                saleCategory: updated.category
            }
        );

        res.json({ message: "Banner updated and products refreshed for sale", banner: updated });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

/* ============================
   UPDATE BANNER IMAGE ONLY
   ============================ */
router.put("/update-image/:id", authMiddleware, adminMiddleware, upload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No image uploaded" });
        }

        const updated = await Banner.findByIdAndUpdate(
            req.params.id,
            {
                imageId: req.file.key,
                imageUrl: req.file.location
            },
            { new: true }
        );

        res.json({ message: "Banner image updated", banner: updated });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

/* ============================
   DELETE BANNER
   ============================ */
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        await Banner.findByIdAndDelete(req.params.id);
        res.json({ message: "Banner deleted" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

/* ============================
   GET ALL BANNERS
   ============================ */
router.get("/", async (req, res) => {
    try {
        const banners = await Banner.find().sort({ createdAt: -1 });
        res.json(banners);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

/* ============================
   GET ACTIVE BANNERS (FILTERED)
   ============================ */
router.get("/active", async (req, res) => {
    try {
        const { type, page } = req.query;

        const filter = { active: true };

        if (type) filter.type = type;     // hero or promo
        if (page) filter.page = page;     // home or gallery

        const banners = await Banner.find(filter).sort({ createdAt: -1 });
        res.json(banners);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

module.exports = router;
