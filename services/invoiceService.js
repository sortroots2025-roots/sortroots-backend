const PDFDocument = require("pdfkit");
const axios = require("axios");

async function generateInvoicePDF(order) {
  const doc = new PDFDocument({ margin: 40 });
  let buffers = [];

  doc.on("data", buffers.push.bind(buffers));
  doc.on("end", () => {});

  // ⭐ Load your logo from S3
  const logoUrl = "https://sortroots-uploads.s3.amazonaws.com/uploads/1785347744950-sortrootslogo.png";
  const logoImage = await axios.get(logoUrl, { responseType: "arraybuffer" });
  const logoBuffer = Buffer.from(logoImage.data, "utf-8");

  // ⭐ HEADER SECTION
  doc.image(logoBuffer, 40, 40, { width: 120 });
  doc.fontSize(16).fillColor("#333").text("SortRoots — Edmonton", 40, 170);

  doc.moveDown(2);

  // ⭐ INVOICE TITLE
  doc.fontSize(22).fillColor("#000").text("INVOICE", { align: "right" });
  doc.moveDown(1);

  // ⭐ CUSTOMER DETAILS
  doc.fontSize(14).fillColor("#444").text("Bill To:", 40);
  doc.fontSize(12).fillColor("#000").text(order.customerName);
  doc.text(order.customerEmail);
  doc.text(order.customerPhone);
  doc.text(order.customerAddress);
  doc.moveDown(2);

  // ⭐ ORDER DETAILS BOX
  doc.rect(40, doc.y, 520, 120).strokeColor("#ccc").stroke();

  doc.fontSize(14).fillColor("#444").text("Order Details", 50, doc.y + 10);
  doc.moveDown(1);

  doc.fontSize(12).fillColor("#000");
  doc.text(`Order ID: ${order._id}`);
  doc.text(`Order Date: ${new Date(order.createdAt).toLocaleDateString()}`);
  doc.text(`Payment Method: ${order.paymentMethod}`);
  doc.text(`Status: ${order.status}`);
  doc.moveDown(2);

  // ⭐ ITEMS TABLE HEADER
  doc.fontSize(14).fillColor("#444").text("Items", 40);
  doc.moveDown(0.5);

  doc.fontSize(12).fillColor("#000");
  doc.text("Product", 40);
  doc.text("Qty", 260);
  doc.text("Price", 320);
  doc.text("Total", 400);
  doc.moveDown(0.5);

  doc.strokeColor("#ccc").lineWidth(1).moveTo(40, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown(0.5);

  // ⭐ ITEMS LOOP
  order.items.forEach((item) => {
    doc.fontSize(12).fillColor("#000");
    doc.text(item.name, 40);
    doc.text(item.quantity.toString(), 260);
    doc.text(`$${item.price.toFixed(2)}`, 320);
    doc.text(`$${(item.price * item.quantity).toFixed(2)}`, 400);
    doc.moveDown(0.5);
  });

  doc.moveDown(1);

  // ⭐ TOTALS SECTION
  doc.strokeColor("#ccc").lineWidth(1).moveTo(40, doc.y).lineTo(560, doc.y).stroke();
  doc.moveDown(1);

  doc.fontSize(14).fillColor("#444").text("Totals", 40);
  doc.moveDown(0.5);

  doc.fontSize(12).fillColor("#000");
  doc.text(`Subtotal: $${order.subtotal.toFixed(2)}`, 40);
  doc.text(`Tax: $${order.tax.toFixed(2)}`, 40);
  doc.text(`Shipping: $${order.shipping.toFixed(2)}`, 40);
  doc.fontSize(16).fillColor("#000").text(`Grand Total: $${order.total.toFixed(2)}`, 40);
  doc.moveDown(2);

  // ⭐ FOOTER
  doc.fontSize(12).fillColor("#777").text("Thank you for shopping with SortRoots!", { align: "center" });
  doc.text("Edmonton, Alberta", { align: "center" });

  doc.end();

  return Buffer.concat(buffers);
}

module.exports = generateInvoicePDF;
