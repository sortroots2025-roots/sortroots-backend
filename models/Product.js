const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    stock: {
        type: Number,
        required: true
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category"
    },
    imageId: {
        type: String,
        default: null
    },
    imageUrl: {
        type: String,
        default: null
    },
    sale: { 
        type: Boolean,
        default: false 
    },
    discount: { 
        type: Number, 
        default: 0 
    },
    saleCategory: { 
        type: String, 
        default: "" 
    },

    featured: {
        type: Boolean,
        default: false
    },

    // ⭐ NEW: mark product as gallery item
    gallery: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

module.exports = mongoose.models.Product || mongoose.model('Product', ProductSchema);
