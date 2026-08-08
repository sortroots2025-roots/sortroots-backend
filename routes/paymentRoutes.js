const express = require("express");
const router = express.Router();
const Stripe = require("stripe");
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

const Order = require("../models/Order");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");

// ⭐ RESEND EMAIL SERVICE
const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);

/* ============================
   PAYMENT CONFIRMATION EMAIL (USER)
   ============================ */
async function sendPaymentConfirmationEmail(order) {
  try {
    await resend.emails.send({
      from: "SortRoots <orders@sortroots.com>",
      to: order.customerEmail,
      subject: `Payment Received - ${order.productName}`,
      html: `
        <div style="font-family: Arial, sans-serif; background:#f7f7f7; padding:20px;">
          <div style="max-width:600px; margin:auto; background:white; border-radius:10px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.1);">

            <div style="background:#000; padding:20px; text-align:center;">
              <h1 style="color:#fff; margin:0; font-size:24px;">SortRoots</h1>
              <p style="color:#fff; margin:5px 0 0;">Payment Confirmation</p>
            </div>

            <div style="padding:20px;">
              <h2 style="color:#333;">Payment Successfully Received</h2>
              <p style="color:#555; font-size:15px;">
                Hi ${order.customerName}, your payment has been successfully processed.
              </p>

              <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

              <h3 style="color:#333;">Order Summary</h3>
              <p><strong>Product:</strong> ${order.productName}</p>
              <p><strong>Quantity:</strong> ${order.quantity}</p>
              <p><strong>Total Paid:</strong> $${order.totalAmount}</p>

              <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

              <h3 style="color:#333;">Customer Details</h3>
              <p><strong>Email:</strong> ${order.customerEmail}</p>
              <p><strong>Phone:</strong> ${order.customerPhone}</p>
              <p><strong>Address:</strong> ${order.customerAddress}</p>

              <hr style="border:none; border-top:1px solid #eee; margin:20px 20px;">

              <p style="color:#555; font-size:14px;">
                Your order is now confirmed. You will receive updates as your order progresses.
              </p>

              <div style="text-align:center; margin-top:30px;">
                <a href="https://sortroots.com" 
                  style="background:#000; color:#fff; padding:12px 25px; border-radius:5px; text-decoration:none; font-size:15px;">
                  Visit SortRoots
                </a>
              </div>

            </div>

            <div style="background:#f0f0f0; padding:15px; text-align:center; font-size:12px; color:#777;">
              © ${new Date().getFullYear()} SortRoots. All rights reserved.
            </div>

          </div>
        </div>
      `,
    });

    console.log("Payment confirmation email sent to customer.");
  } catch (err) {
    console.log("PAYMENT CONFIRMATION EMAIL ERROR:", err);
  }
}

/* ============================
   PAYMENT CONFIRMATION EMAIL (ADMIN)
   ============================ */
async function sendAdminPaymentEmail(order) {
  try {
    await resend.emails.send({
      from: "SortRoots Admin <orders@sortroots.com>",
      to: process.env.ADMIN_EMAIL,
      subject: `Payment Completed - ${order.customerName}`,
      html: `
        <h2>Payment Completed</h2>

        <p><strong>Customer:</strong> ${order.customerName}</p>
        <p><strong>Email:</strong> ${order.customerEmail}</p>
        <p><strong>Phone:</strong> ${order.customerPhone}</p>

        <p><strong>Product:</strong> ${order.productName}</p>
        <p><strong>Quantity:</strong> ${order.quantity}</p>
        <p><strong>Total Paid:</strong> $${order.totalAmount}</p>

        <p><strong>Order ID:</strong> ${order._id}</p>
      `,
    });

    console.log("Admin payment notification sent.");
  } catch (err) {
    console.log("ADMIN PAYMENT EMAIL ERROR:", err);
  }
}

/* ============================
   CREATE STRIPE CHECKOUT SESSION
   ============================ */
router.post("/create-checkout-session", async (req, res) => {
  try {
    const { orderId } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "cad",
            product_data: {
              name: order.productName,
              description: order.notes || "Custom order",
            },
            unit_amount: Math.round(order.totalAmount * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.STRIPE_SUCCESS_URL}?orderId=${order._id}`,
      cancel_url: `${process.env.STRIPE_CANCEL_URL}?orderId=${order._id}`,
    });

    res.json({ id: session.id, url: session.url });
  } catch (error) {
    console.log("STRIPE SESSION ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

/* ============================
   MARK ORDER AS PAID
   ============================ */
router.post("/mark-paid", async (req, res) => {
  try {
    const { orderId } = req.body;

    const updated = await Order.findByIdAndUpdate(
      orderId,
      { paymentStatus: "Paid" },
      { new: true }
    );

    // ⭐ Send emails
    await sendPaymentConfirmationEmail(updated);
    await sendAdminPaymentEmail(updated);

    res.json({ message: "Order marked as paid", order: updated });
  } catch (error) {
    console.log("MARK PAID ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});
module.exports = router;
