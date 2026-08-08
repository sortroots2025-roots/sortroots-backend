const mongoose = require("mongoose");

const BannerSchema = new mongoose.Schema({
    title: { type: String, required: true },
    subtitle: { type: String },

    // Button text (CTA)
    buttonText: { type: String, default: null },

    // Category selected from dropdown
    category: { type: String, required: true },

    // Discount percentage
    discount: { type: Number, required: true },

    // Banner type: hero (big) or promo (small)
    type: {
        type: String,
        enum: ["hero", "promo"],
        default: "hero"
    },
       page: {
        type: String,
        enum: ["home", "gallery"],
        required: true
    },

    // Image stored in S3 or local
    imageId: { type: String, required: true },
    imageUrl: { type: String, required: true },

    // Active or inactive
    active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model("Banner", BannerSchema);
