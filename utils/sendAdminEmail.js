const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const ADMIN_EMAIL = "your-email@example.com"; // ⭐ Put your email here

module.exports = async function sendAdminEmail(order) {
  try {
    await resend.emails.send({
      from: "orders@yourdomain.com", // ⭐ You can use any domain
      to: ADMIN_EMAIL,
      subject: "New Order Received",
      html: `
        <h2>New Order Received</h2>
        <p><strong>Order ID:</strong> ${order._id}</p>
        <p><strong>Name:</strong> ${order.customerName}</p>
        <p><strong>Email:</strong> ${order.customerEmail}</p>
        <p><strong>Phone:</strong> ${order.customerPhone}</p>
        <p><strong>Product:</strong> ${order.items[0]?.productName}</p>
        <p><strong>Quantity:</strong> ${order.items[0]?.quantity}</p>
        <p><strong>Notes:</strong> ${order.customNotes || "None"}</p>
        <p><strong>File:</strong> ${order.fileUrl || "No file uploaded"}</p>
      `
    });

    console.log("Admin email sent");
  } catch (error) {
    console.log("Email error:", error);
  }
};
