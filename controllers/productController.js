const Product = require("../models/Product");

// Create product
exports.createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            stock,
            imageId,
            imageUrl
        } = req.body;

        if (!name || !price || !category || !imageId || !imageUrl) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock,
            imageId,
            imageUrl
        });

        res.status(201).json(product);

    } catch (err) {
        console.error("Create Product Error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// Get all products
exports.getProducts = async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json(products);
    } catch (err) {
        console.error("Get Products Error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// Get single product
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ error: "Product not found" });
        }

        res.json(product);

    } catch (err) {
        console.error("Get Product Error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// Update product
exports.updateProduct = async (req, res) => {
    try {
        const updated = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ error: "Product not found" });
        }

        res.json(updated);

    } catch (err) {
        console.error("Update Product Error:", err);
        res.status(500).json({ error: "Server error" });
    }
};

// Delete product
exports.deleteProduct = async (req, res) => {
    try {
        const deleted = await Product.findByIdAndDelete(req.params.id);

        if (!deleted) {
            return res.status(404).json({ error: "Product not found" });
        }

        res.json({ message: "Product deleted" });

    } catch (err) {
        console.error("Delete Product Error:", err);
        res.status(500).json({ error: "Server error" });
    }
};
