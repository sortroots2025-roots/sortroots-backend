const mongoose = require("mongoose");

const BlogSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  imageUrl: { type: String },
  imageKey: { type: String },
  author: { type: String, default: "Admin" },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "BlogCategory" },

  // ⭐ NEW FIELDS
  youtubeUrl: { type: String },
  featured: { type: Boolean, default: false }

}, { timestamps: true });

module.exports = mongoose.models.Blog || mongoose.model("Blog", BlogSchema);
