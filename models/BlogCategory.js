const mongoose = require("mongoose");

const BlogCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true }
}, { timestamps: true });

module.exports = mongoose.models.BlogCategory || mongoose.model("BlogCategory", BlogCategorySchema);
