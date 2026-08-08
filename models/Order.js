const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema(
  {
    // CUSTOMER INFO
    customerName: {
      type: String,
      required: true,
      trim: true
    },

    customerEmail: {
      type: String,
      required: true,
      trim: true
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true
    },

    customerAddress: {
      type: String,
      required: true,
      trim: true
    },

    // PRODUCT INFO
    productName: {
      type: String,
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    notes: {
      type: String,
      default: ""
    },

    // CUSTOMIZE FIELDS
    size: {
      type: String,
      default: ""
    },

    color: {
      type: String,
      default: ""
    },

    printSize: {
      type: String,
      default: ""
    },

    // SHOP READY FIELDS
    price: {
      type: Number,
      default: null
    },

    totalAmount: {
      type: Number,
      default: null
    },

    // FILE UPLOAD
    fileUpload: {
      type: String,
      default: null
    },

    fileUrl: {
      type: String,
      default: null
    },
    zohoCustomerId: { 
      type: String, default: null
     },
    zohoInvoiceId: {
    type: String, default: null
    },


    // ORDER STATUS
    orderStatus: {
      type: String,
      enum: ["Pending", "Approved", "Completed"],
      default: "Pending"
    },

    paymentStatus: {
      type: String,
      enum: ["Pending Payment", "Paid", "Manual Payment"],
      default: "Pending Payment"
    }
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Order || mongoose.model("Order", OrderSchema);
