const express = require("express");
const router = express.Router();
const axios = require("axios");

const Order = require("../models/Order");
const upload = require("../middleware/s3Upload");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");

// ⭐ Zoho (full mode)
const {
  getAccessToken,
  createZohoCustomer,
  createZohoInvoice
} = require("../services/zohoService");


// ⭐ RESEND EMAIL SERVICE
const { Resend } = require("resend");
const resend = new Resend(process.env.RESEND_API_KEY);

// ⭐ YOUR LOGO URL
const LOGO_URL = "https://sortroots-uploads.s3.amazonaws.com/uploads/1785347744950-sortrootslogo.png";

/* ============================
   PREMIUM BRANDED EMAIL WRAPPER
   ============================ */
function wrapEmailTemplate(title, bodyHtml) {
  return `
    <div style="font-family: Arial, sans-serif; background:#f7f7f7; padding:20px;">
      <div style="max-width:600px; margin:auto; background:white; border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.1);">

        <div style="padding:25px; text-align:center; background:#000;">
          <img src="${LOGO_URL}" width="140" style="margin-bottom:10px;" />
          <h1 style="color:#fff; margin:0; font-size:22px;">SortRoots — Edmonton</h1>
          <p style="color:#fff; margin:5px 0 0; font-size:14px;">${title}</p>
        </div>

        <div style="padding:25px;">
          ${bodyHtml}
        </div>

        <div style="background:#f0f0f0; padding:15px; text-align:center; font-size:12px; color:#777;">
          © ${new Date().getFullYear()} SortRoots. All rights reserved.
        </div>

      </div>
    </div>
  `;
}

/* ============================
   ADMIN EMAIL (PREMIUM)
   ============================ */
async function sendAdminEmail(order) {
  try {
    const bodyHtml = `
      <h2 style="color:#000; margin-bottom:10px;">New Order Received</h2>

      <h3 style="color:#333;">Customer Details</h3>
      <p><strong>Name:</strong> ${order.customerName}</p>
      <p><strong>Email:</strong> ${order.customerEmail}</p>
      <p><strong>Phone:</strong> ${order.customerPhone}</p>
      <p><strong>Address:</strong> ${order.customerAddress}</p>

      <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

      <h3 style="color:#333;">Order Details</h3>
      <p><strong>Product:</strong> ${order.productName}</p>
      <p><strong>Quantity:</strong> ${order.quantity}</p>
      <p><strong>Total Amount:</strong> $${order.totalAmount || "Pending (Custom Order)"}</p>
      <p><strong>Status:</strong> ${order.orderStatus}</p>
      <p><strong>Payment:</strong> ${order.paymentStatus}</p>

      <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

      <p><strong>Notes:</strong> ${order.notes || "N/A"}</p>
    `;

    await resend.emails.send({
      from: "SortRoots Orders <orders@sortroots.com>",
      to: process.env.ADMIN_EMAIL,
      subject: `New Order Received - ${order.customerName}`,
      html: wrapEmailTemplate("New Order Notification", bodyHtml),
    });

    console.log("Admin notified via Resend.");
  } catch (err) {
    console.log("EMAIL ERROR:", err);
  }
}

/* ============================
   CUSTOMER ORDER CONFIRMATION (PREMIUM)
   ============================ */
async function sendCustomerEmail(order) {
  try {
    const bodyHtml = `
      <h2 style="color:#000;">Thank You for Your Order, ${order.customerName}!</h2>
      <p style="color:#555; font-size:15px;">
        We’ve received your order and our team has started processing it.
      </p>

      <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

      <h3 style="color:#333;">Order Summary</h3>
      <p><strong>Product:</strong> ${order.productName}</p>
      <p><strong>Quantity:</strong> ${order.quantity}</p>
      <p><strong>Total Amount:</strong> $${order.totalAmount || "Pending (Custom Order)"}</p>

      <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

      <h3 style="color:#333;">Your Details</h3>
      <p><strong>Email:</strong> ${order.customerEmail}</p>
      <p><strong>Phone:</strong> ${order.customerPhone}</p>
      <p><strong>Address:</strong> ${order.customerAddress}</p>

      <p style="color:#555; font-size:14px; margin-top:20px;">
        You will receive updates as your order moves through processing.
      </p>

      <div style="text-align:center; margin-top:30px;">
        <a href="https://sortroots.com" 
           style="background:#000; color:#fff; padding:12px 25px; border-radius:5px; text-decoration:none; font-size:15px;">
          Visit SortRoots
        </a>
      </div>
    `;

    await resend.emails.send({
      from: "SortRoots <orders@sortroots.com>",
      to: order.customerEmail,
      subject: `Your Order Has Been Received - ${order.productName}`,
      html: wrapEmailTemplate("Order Confirmation", bodyHtml),
    });

    console.log("Customer notified via Resend.");
  } catch (err) {
    console.log("CUSTOMER EMAIL ERROR:", err);
  }
}

/* ============================
   ORDER STATUS UPDATE EMAIL (PREMIUM)
   ============================ */
async function sendOrderStatusEmail(order) {
  try {
    const bodyHtml = `
      <h2 style="color:#000;">Your Order Status Has Been Updated</h2>
      <p style="color:#555; font-size:15px;">
        Hi ${order.customerName}, your order status has changed.
      </p>

      <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

      <h3 style="color:#333;">Order Summary</h3>
      <p><strong>Product:</strong> ${order.productName}</p>
      <p><strong>Quantity:</strong> ${order.quantity}</p>
      <p><strong>Status:</strong> ${order.orderStatus}</p>
      <p><strong>Payment:</strong> ${order.paymentStatus}</p>

      <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">

      <h3 style="color:#333;">Your Details</h3>
      <p><strong>Email:</strong> ${order.customerEmail}</p>
      <p><strong>Phone:</strong> ${order.customerPhone}</p>
      <p><strong>Address:</strong> ${order.customerAddress}</p>

      <div style="text-align:center; margin-top:30px;">
        <a href="https://sortroots.com" 
           style="background:#000; color:#fff; padding:12px 25px; border-radius:5px; text-decoration:none; font-size:15px;">
          View Your Order
        </a>
      </div>
    `;

    await resend.emails.send({
      from: "SortRoots <orders@sortroots.com>",
      to: order.customerEmail,
      subject: `Your Order Status Updated - ${order.productName}`,
      html: wrapEmailTemplate("Order Status Update", bodyHtml),
    });

    console.log("Order status email sent to customer.");
  } catch (err) {
    console.log("ORDER STATUS EMAIL ERROR:", err);
  }
}

/* ============================
   CREATE ORDER (WITH ZOHO AUTO)
   ============================ */
router.post("/", upload.single("file"), async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      productName,
      quantity,
      notes,
      size,
      color,
      printSize,
      price,
      totalAmount
    } = req.body;

    // 1️⃣ Save order in MongoDB
    const order = new Order({
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      productName,
      quantity,
      notes,
      size,
      color,
      printSize,
      price: price || null,
      totalAmount: totalAmount || null,
      orderStatus: "Pending",
      paymentStatus: price ? "Pending Payment" : "Manual Payment",
      fileUpload: req.file ? req.file.key : null,
      fileUrl: req.file ? req.file.location : null
    });

    await order.save();

    // 2️⃣ Create Zoho Customer
    const zohoCustomerId = await createZohoCustomer(order);

    // 3️⃣ Create Zoho Invoice
    const zohoInvoiceId = await createZohoInvoice(order, zohoCustomerId);

    // 4️⃣ Save Zoho IDs inside MongoDB
    order.zohoCustomerId = zohoCustomerId;
    order.zohoInvoiceId = zohoInvoiceId;
    await order.save();

    // 5️⃣ Send emails
    await sendAdminEmail(order);
    await sendCustomerEmail(order);

    // 6️⃣ Return response
    res.json({
      message: "Order created successfully",
      order,
      zohoCustomerId,
      zohoInvoiceId
    });

  } catch (error) {
    console.log("ORDER CREATE ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


/* ============================
   SAFE MANUAL ZOHO TEST ROUTE
   ============================ */
router.get("/zoho/test", async (req, res) => {
  try {
    const testOrder = {
      customerName: "Test User",
      customerEmail: "test@example.com",
      customerPhone: "000-000-0000",
      customerAddress: "Edmonton, Alberta",
      productName: "Test Product",
      quantity: 1,
      price: 10,
      notes: "Testing Zoho Invoice"
    };

    const customerId = await createZohoCustomer(testOrder);
    const invoiceId = await createZohoInvoice(testOrder, customerId);

    res.json({
      message: "Zoho test invoice created",
      customerId,
      invoiceId
    });

  } catch (err) {
    console.log("ZOHO TEST ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});
/* ============================
   MANUAL ZOHO INVOICE CREATION
   ============================ */
router.post("/zoho/invoice/create", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      productName,
      quantity,
      price
    } = req.body;

    const order = {
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      productName,
      quantity,
      price
    };

    const customerId = await createZohoCustomer(order);
    const invoiceId = await createZohoInvoice(order, customerId);

    res.json({
      message: "Zoho invoice created successfully",
      customerId,
      invoiceId
    });

  } catch (err) {
    console.log("ZOHO MANUAL INVOICE ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to create Zoho invoice" });
  }
});


/* ============================
   DOWNLOAD ZOHO INVOICE PDF
   ============================ */
router.get("/zoho/invoice/:invoiceId/pdf", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const invoiceId = req.params.invoiceId;

    const accessToken = await getAccessToken(); // from zohoService.js

    const url = `https://www.zohoapis.ca/books/v3/invoices/${invoiceId}?organization_id=110002648859&accept=pdf`;

    const response = await axios.get(url, {
      responseType: "arraybuffer",
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=invoice_${invoiceId}.pdf`);

    res.send(response.data);

  } catch (err) {
    console.log("ZOHO PDF ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to download invoice PDF" });
  }
});

/* ============================
   GET ZOHO INVOICE STATUS
   ============================ */
router.get("/zoho/invoice/:invoiceId/status", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const invoiceId = req.params.invoiceId;

    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/invoices/${invoiceId}?organization_id=110002648859`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const invoice = response.data.invoice;

    res.json({
      invoiceId,
      status: invoice.invoice_status,
      paymentStatus: invoice.payment_status,
      total: invoice.total,
      balance: invoice.balance,
      date: invoice.date
    });

  } catch (err) {
    console.log("ZOHO STATUS ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch invoice status" });
  }
});

/* ============================
   SEND ZOHO PAYMENT LINK
   ============================ */
router.post("/zoho/invoice/:invoiceId/payment-link", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const invoiceId = req.params.invoiceId;

    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/invoices/${invoiceId}/paymentreminder?organization_id=110002648859`;

    const response = await axios.post(url, {}, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    res.json({
      message: "Payment link sent successfully",
      invoiceId,
      zohoResponse: response.data
    });

  } catch (err) {
    console.log("ZOHO PAYMENT LINK ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to send payment link" });
  }
});

/* ============================
   SEND ZOHO INVOICE EMAIL
   ============================ */
router.post("/zoho/invoice/:invoiceId/email", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const invoiceId = req.params.invoiceId;

    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/invoices/${invoiceId}/email?organization_id=110002648859`;

    const response = await axios.post(url, {}, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    res.json({
      message: "Invoice email sent successfully",
      invoiceId,
      zohoResponse: response.data
    });

  } catch (err) {
    console.log("ZOHO INVOICE EMAIL ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to send invoice email" });
  }
});


/* ============================
   GET ALL ZOHO CUSTOMERS
   ============================ */
router.get("/zoho/customers", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/contacts?organization_id=110002648859`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const customers = response.data.contacts;

    res.json({
      count: customers.length,
      customers
    });

  } catch (err) {
    console.log("ZOHO CUSTOMER SYNC ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch Zoho customers" });
  }
});

/* ============================
   GET ALL ZOHO PRODUCTS / ITEMS
   ============================ */
router.get("/zoho/products", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/items?organization_id=110002648859`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const products = response.data.items;

    res.json({
      count: products.length,
      products
    });

  } catch (err) {
    console.log("ZOHO PRODUCT SYNC ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch Zoho products" });
  }
});


/* ============================
   GET ALL ZOHO INVOICES (ORDER LIST)
   ============================ */
router.get("/zoho/invoices", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/invoices?organization_id=110002648859`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const invoices = response.data.invoices;

    res.json({
      count: invoices.length,
      invoices
    });

  } catch (err) {
    console.log("ZOHO INVOICE LIST ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch Zoho invoices" });
  }
});


/* ============================
   CREATE ZOHO Price update (CREDIT NOTE)
   ============================ */
router.put("/update-price/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { price } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.price = price;
    order.totalAmount = price * order.quantity;
    await order.save();

    res.json({ message: "Price updated successfully", order });

  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});



/* ============================
   CREATE ZOHO REFUND (CREDIT NOTE)
   ============================ */
router.post("/zoho/invoice/:invoiceId/refund", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const invoiceId = req.params.invoiceId;

    const accessToken = await getAccessToken();

    // Refund amount (optional override)
    const { amount } = req.body;

    // Fetch invoice details first
    const invoiceUrl = `https://www.zohoapis.ca/books/v3/invoices/${invoiceId}?organization_id=110002648859`;

    const invoiceResponse = await axios.get(invoiceUrl, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const invoice = invoiceResponse.data.invoice;

    // Use invoice total if no custom amount provided
    const refundAmount = amount || invoice.total;

    // Create credit note
    const creditNoteUrl = `https://www.zohoapis.ca/books/v3/creditnotes?organization_id=110002648859`;

    const creditNotePayload = {
      customer_id: invoice.customer_id,
      reference_invoice_id: invoiceId,
      line_items: invoice.line_items.map(item => ({
        item_id: item.item_id,
        name: item.name,
        quantity: item.quantity,
        rate: item.rate
      })),
      total: refundAmount
    };

    const creditNoteResponse = await axios.post(creditNoteUrl, creditNotePayload, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    res.json({
      message: "Refund (credit note) created successfully",
      invoiceId,
      creditNoteId: creditNoteResponse.data.creditnote.creditnote_id,
      zohoResponse: creditNoteResponse.data
    });

  } catch (err) {
    console.log("ZOHO REFUND ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to create refund (credit note)" });
  }
});

/* ============================
   ZOHO DASHBOARD STATS
   ============================ */
router.get("/zoho/dashboard", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    // Fetch invoices
    const invoicesUrl = `https://www.zohoapis.ca/books/v3/invoices?organization_id=110002648859`;
    const invoicesResponse = await axios.get(invoicesUrl, {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` }
    });

    const invoices = invoicesResponse.data.invoices;

    // Fetch customers
    const customersUrl = `https://www.zohoapis.ca/books/v3/contacts?organization_id=110002648859`;
    const customersResponse = await axios.get(customersUrl, {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` }
    });

    const customers = customersResponse.data.contacts;

    // Fetch products
    const productsUrl = `https://www.zohoapis.ca/books/v3/items?organization_id=110002648859`;
    const productsResponse = await axios.get(productsUrl, {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` }
    });

    const products = productsResponse.data.items;

    // Dashboard calculations
    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter(i => i.payment_status === "paid").length;
    const unpaidInvoices = invoices.filter(i => i.payment_status === "unpaid").length;
    const overdueInvoices = invoices.filter(i => i.invoice_status === "overdue").length;

    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const outstandingBalance = invoices.reduce((sum, inv) => sum + inv.balance, 0);

    // Today's revenue
    const today = new Date().toISOString().split("T")[0];
    const todaysRevenue = invoices
      .filter(inv => inv.date === today)
      .reduce((sum, inv) => sum + inv.total, 0);

    // This month's revenue
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const monthlyRevenue = invoices
      .filter(inv => inv.date.startsWith(currentMonth))
      .reduce((sum, inv) => sum + inv.total, 0);

    res.json({
      invoices: {
        total: totalInvoices,
        paid: paidInvoices,
        unpaid: unpaidInvoices,
        overdue: overdueInvoices
      },
      revenue: {
        totalRevenue,
        outstandingBalance,
        todaysRevenue,
        monthlyRevenue
      },
      customers: {
        count: customers.length
      },
      products: {
        count: products.length
      }
    });

  } catch (err) {
    console.log("ZOHO DASHBOARD ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
  }
});


/* ============================
   GET ALL ZOHO PAYMENTS (PAYMENT HISTORY)
   ============================ */
router.get("/zoho/payments", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/customerpayments?organization_id=110002648859`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const payments = response.data.customerpayments;

    res.json({
      count: payments.length,
      payments
    });

  } catch (err) {
    console.log("ZOHO PAYMENT HISTORY ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch Zoho payment history" });
  }
});


/* ============================
   GET ALL ZOHO EXPENSES
   ============================ */
router.get("/zoho/expenses", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    const url = `https://www.zohoapis.ca/books/v3/expenses?organization_id=110002648859`;

    const response = await axios.get(url, {
      headers: {
        Authorization: `Zoho-oauthtoken ${accessToken}`
      }
    });

    const expenses = response.data.expenses;

    res.json({
      count: expenses.length,
      expenses
    });

  } catch (err) {
    console.log("ZOHO EXPENSE SYNC ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch Zoho expenses" });
  }
});

/* ============================
   ZOHO PROFIT / LOSS DASHBOARD
   ============================ */
router.get("/zoho/profit-loss", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const accessToken = await getAccessToken();

    // Fetch invoices (revenue)
    const invoicesUrl = `https://www.zohoapis.ca/books/v3/invoices?organization_id=110002648859`;
    const invoicesResponse = await axios.get(invoicesUrl, {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` }
    });

    const invoices = invoicesResponse.data.invoices;

    // Fetch expenses
    const expensesUrl = `https://www.zohoapis.ca/books/v3/expenses?organization_id=110002648859`;
    const expensesResponse = await axios.get(expensesUrl, {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` }
    });

    const expenses = expensesResponse.data.expenses;

    // Revenue calculations
    const totalRevenue = invoices.reduce((sum, inv) => sum + inv.total, 0);

    // Expense calculations
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.total, 0);

    // Profit
    const profit = totalRevenue - totalExpenses;

    // Today's profit
    const today = new Date().toISOString().split("T")[0];

    const todaysRevenue = invoices
      .filter(inv => inv.date === today)
      .reduce((sum, inv) => sum + inv.total, 0);

    const todaysExpenses = expenses
      .filter(exp => exp.date === today)
      .reduce((sum, exp) => sum + exp.total, 0);

    const todaysProfit = todaysRevenue - todaysExpenses;

    // Monthly profit
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

    const monthlyRevenue = invoices
      .filter(inv => inv.date.startsWith(currentMonth))
      .reduce((sum, inv) => sum + inv.total, 0);

    const monthlyExpenses = expenses
      .filter(exp => exp.date.startsWith(currentMonth))
      .reduce((sum, exp) => sum + exp.total, 0);

    const monthlyProfit = monthlyRevenue - monthlyExpenses;

    // Expense category breakdown
    const categoryBreakdown = {};

    expenses.forEach(exp => {
      const category = exp.expense_account_name || "Uncategorized";
      categoryBreakdown[category] = (categoryBreakdown[category] || 0) + exp.total;
    });

    res.json({
      revenue: {
        totalRevenue,
        monthlyRevenue,
        todaysRevenue
      },
      expenses: {
        totalExpenses,
        monthlyExpenses,
        todaysExpenses,
        categoryBreakdown
      },
      profit: {
        totalProfit: profit,
        monthlyProfit,
        todaysProfit
      }
    });

  } catch (err) {
    console.log("ZOHO PROFIT/LOSS ERROR:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch profit/loss data" });
  }
});


/* ============================
   GET ALL ORDERS
   ============================ */
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.log("ORDER GET ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

/* ============================
   GET SINGLE ORDER (WITH ZOHO LINK)
   ============================ */
router.get("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Add Zoho Invoice Link
    const zohoInvoiceLink = order.zohoInvoiceId
      ? `https://books.zoho.com/app#/invoices/${order.zohoInvoiceId}`
      : null;

    res.json({
      ...order._doc,
      zohoInvoiceLink
    });

  } catch (error) {
    console.log("ORDER GET ONE ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


/* ============================
   UPDATE ORDER STATUS
   ============================ */
router.put("/status/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { orderStatus, paymentStatus } = req.body;

    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus, paymentStatus },
      { new: true }
    );

    await sendOrderStatusEmail(updated);

    res.json({ message: "Order updated", order: updated });

  } catch (error) {
    console.log("ORDER STATUS UPDATE ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

/* ============================
   DELETE ORDER
   ============================ */
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    await Order.findByIdAndDelete(req.params.id);

    res.json({ message: "Order deleted successfully" });

  } catch (error) {
    console.log("ORDER DELETE ERROR:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});


// ============================
// ZOHO CALLBACK ROUTE (REQUIRED)
// ============================
router.get("/zoho/callback", (req, res) => {
  const code = req.query.code;

  if (!code) {
    return res.status(400).send("No code received from Zoho");
  }

  res.send(`
    <h2>Zoho Authorization Code</h2>
    <p>Copy this code and use it in CMD to generate your refresh token:</p>
    <pre>${code}</pre>
  `);
});

/* ============================
   ZOHO WEBHOOK RECEIVER
   ============================ */
router.post("/zoho/webhook", async (req, res) => {
  try {
    const event = req.body;

    console.log("📩 ZOHO WEBHOOK RECEIVED:", event);

    // Handle invoice updates
    if (event.invoice) {
      const invoice = event.invoice;

      // Find order by Zoho invoice ID
      const order = await Order.findOne({ zohoInvoiceId: invoice.invoice_id });

      if (order) {
        // Update payment status
        if (invoice.payment_status) {
          order.paymentStatus = invoice.payment_status;
        }

        // Update order status based on Zoho invoice status
        if (invoice.invoice_status) {
          order.orderStatus = invoice.invoice_status;
        }

        await order.save();
        console.log("Order updated from Zoho webhook.");
      }
    }

    // Handle customer updates
    if (event.customer) {
      console.log("Customer updated in Zoho:", event.customer.customer_id);
      // (Optional future step: sync customer details into MongoDB)
    }

    res.json({ message: "Webhook received" });

  } catch (err) {
    console.log("ZOHO WEBHOOK ERROR:", err.message);
    res.status(500).json({ error: "Webhook processing failed" });
  }
});



module.exports = router;
