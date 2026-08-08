const mongoose = require("mongoose");

const ImageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  originalName: { type: String },
  key: { type: String }
}, { timestamps: true });

module.exports = mongoose.models.Image || mongoose.model("Image", ImageSchema);
