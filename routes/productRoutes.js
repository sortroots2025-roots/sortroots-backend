const express = require('express');
const router = express.Router();

const Product = require('../models/Product');
const Category = require('../models/Category');

const upload = require("../middleware/s3Upload");
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');


/* ============================
   UPLOAD PRODUCT IMAGE (S3)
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
      console.log("IMAGE UPLOAD ERROR:", error);
      res.status(500).json({
        message: "Image upload failed",
        error: error.message
      });
    }
  }
);


/* ============================
   CREATE PRODUCT (IMAGE REQUIRED)
   ============================ */
router.post(
  '/',
  authMiddleware,
  adminMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Image is required for product creation" });
      }

      const { name, description, price, stock, category, featured, gallery } = req.body;

      const cat = await Category.findOne({ name: category });
      if (!cat) {
        return res.status(400).json({ message: "Category not found" });
      }

      const product = new Product({
        name,
        description,
        price,
        stock,
        category: cat._id,
        featured: featured || false,
        gallery: gallery || false,
        imageId: req.file.key,
        imageUrl: req.file.location
      });

      await product.save();
      res.json({ message: "Product created", product });

    } catch (error) {
      console.log("PRODUCT CREATE ERROR:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);


/* ============================
   GET ALL PRODUCTS
   ============================ */
router.get('/', async (req, res) => {
  try {
    const { category, featured } = req.query;
    let filter = {};

    if (category) {
      const cat = await Category.findOne({ name: category });
      if (!cat) return res.json([]);
      filter.category = cat._id;
    }

    if (featured === "true") {
      filter.featured = true;
    }

    const products = await Product.find(filter).populate('category');
    res.json(products);

  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


/* ============================
   GET SALE PRODUCTS
   ============================ */
router.get("/sale", async (req, res) => {
  try {
    const products = await Product.find({ sale: true })
      .populate("category")
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (err) {
    console.error(err);
    res.json([]);
  }
});


/* ============================
   GET FEATURED PRODUCTS
   ============================ */
router.get("/featured", async (req, res) => {
  try {
    const products = await Product.find({ featured: true })
      .populate("category")
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    console.log("FEATURED PRODUCTS ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


/* ============================
   GET SHOP READY PRODUCTS
   ============================ */
router.get("/shop-ready", async (req, res) => {
  try {
    const shopReadyCategory = await Category.findOne({ name: "Shop Ready" });

    if (!shopReadyCategory) {
      return res.json([]);
    }

    const products = await Product.find({ category: shopReadyCategory._id })
      .populate("category")
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    console.log("SHOP READY PRODUCTS ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

/* ============================
   GET GALLERY PRODUCTS
   ============================ */
router.get("/gallery", async (req, res) => {
  try {
    const products = await Product.find({ gallery: true })
      .populate("category", "name slug")
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (error) {
    console.log("GALLERY PRODUCTS ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


/* ============================
   GET SINGLE PRODUCT
   ============================ */
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('category');
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    console.log("PRODUCT GET ONE ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


/* ============================
   TOGGLE FEATURED PRODUCT
   ============================ */
router.put(
  "/feature/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ message: "Product not found" });

      product.featured = !product.featured;
      await product.save();

      res.json({
        message: product.featured
          ? "Product marked as featured"
          : "Product unmarked as featured",
        product
      });

    } catch (error) {
      console.log("FEATURE TOGGLE ERROR:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);


/* ============================
   UPDATE PRODUCT (NO IMAGE)
   ============================ */
router.put(
  "/update/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const updated = await Product.findByIdAndUpdate(
        req.params.id,
        req.body,
        { returnDocument: "after" }
      );

      if (!updated) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.json({ message: "Product updated", product: updated });

    } catch (error) {
      console.log("PRODUCT UPDATE ERROR:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);


/* ============================
   UPDATE PRODUCT IMAGE (S3)
   ============================ */
router.put(
  "/update-image/:id",
  authMiddleware,
  adminMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      const updateData = {
        ...req.body,
        imageId: req.file.key,
        imageUrl: req.file.location
      };

      const updated = await Product.findByIdAndUpdate(
        req.params.id,
        updateData,
        { returnDocument: "after" }
      );

      if (!updated) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.json({ message: "Product updated", product: updated });

    } catch (error) {
      console.log("PRODUCT IMAGE UPDATE ERROR:", error);
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);

/* ============================
   DELETE PRODUCT + DELETE IMAGE FROM S3
   ============================ */
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // ⭐ DELETE IMAGE FROM S3
    if (product.imageUrl) {
      const aws = require("aws-sdk");
      const s3 = new aws.S3();

      // Extract S3 key from full URL
      const key = product.imageUrl.replace(
        `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/`,
        ""
      );

      await s3
        .deleteObject({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key
        })
        .promise();

      console.log("S3 IMAGE DELETED:", key);
    }

    // ⭐ DELETE PRODUCT FROM DATABASE
    await Product.findByIdAndDelete(req.params.id);

    res.json({ message: "Product deleted successfully" });

  } catch (error) {
    console.log("PRODUCT DELETE ERROR:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
});




module.exports = router;
