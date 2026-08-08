const axios = require("axios");
const Order = require("../models/Order");
const { getAccessToken } = require("../services/zohoService");

async function syncZohoInvoices() {
  try {
    console.log("🔄 Auto-sync: Checking Zoho invoice statuses...");

    const accessToken = await getAccessToken();

    // Get all orders that have Zoho invoice IDs
    const orders = await Order.find({ zohoInvoiceId: { $exists: true } });

    for (const order of orders) {
      const invoiceId = order.zohoInvoiceId;

      const url = `https://www.zohoapis.ca/books/v3/invoices/${invoiceId}?organization_id=110002648859`;

      const response = await axios.get(url, {
        headers: {
          Authorization: `Zoho-oauthtoken ${accessToken}`
        }
      });

      const invoice = response.data.invoice;

      // Update order fields
      order.paymentStatus = invoice.payment_status || order.paymentStatus;
      order.orderStatus = invoice.invoice_status || order.orderStatus;

      await order.save();

      console.log(`✔ Synced invoice ${invoiceId} → ${invoice.invoice_status}`);
    }

    console.log("✅ Auto-sync completed.");

  } catch (err) {
    console.log("❌ Auto-sync error:", err.response?.data || err.message);
  }
}

// Run every 10 minutes
setInterval(syncZohoInvoices, 10 * 60 * 1000);

module.exports = syncZohoInvoices;
