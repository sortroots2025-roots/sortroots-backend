const axios = require("axios");

const ZOHO_CLIENT_ID = process.env.ZOHO_CLIENT_ID;
const ZOHO_CLIENT_SECRET = process.env.ZOHO_CLIENT_SECRET;
const ZOHO_REFRESH_TOKEN = process.env.ZOHO_REFRESH_TOKEN;

async function getAccessToken() {
  try {
    const url = `https://accounts.zohocloud.ca/oauth/v2/token?refresh_token=${ZOHO_REFRESH_TOKEN}&client_id=${ZOHO_CLIENT_ID}&client_secret=${ZOHO_CLIENT_SECRET}&grant_type=refresh_token`;

    const response = await axios.post(url);
    return response.data.access_token;

  } catch (err) {
    console.log("ZOHO TOKEN ERROR:", err.response?.data || err.message);
    throw new Error("Failed to generate Zoho access token");
  }
}

async function createZohoCustomer(order) {
  try {
    const accessToken = await getAccessToken();

    const response = await axios.post(
      "https://www.zohoapis.ca/books/v3/contacts?organization_id=110002648859",
      {
        contact_name: order.customerName,
        company_name: "SortRoots",
        billing_address: {
          address: order.customerAddress
        },
        contact_persons: [
          {
            first_name: order.customerName,
            email: order.customerEmail,
            phone: order.customerPhone
          }
        ]
      },
      {
        headers: {
          Authorization: `Zoho-oauthtoken ${accessToken}`
        }
      }
    );

    return response.data.contact.contact_id;

  } catch (err) {
    console.log("ZOHO CUSTOMER ERROR:", err.response?.data || err.message);
    throw new Error("Failed to create Zoho customer");
  }
}

async function createZohoInvoice(order, customerId) {
  try {
    const accessToken = await getAccessToken();

    const response = await axios.post(
      "https://www.zohoapis.ca/books/v3/invoices?organization_id=110002648859",
      {
        customer_id: customerId,
        line_items: [
          {
            name: order.productName,
            quantity: order.quantity,
            rate: order.price || 0
          }
        ]
      },
      {
        headers: {
          Authorization: `Zoho-oauthtoken ${accessToken}`
        }
      }
    );

    return response.data.invoice.invoice_id;

  } catch (err) {
    console.log("ZOHO INVOICE ERROR:", err.response?.data || err.message);
    throw new Error("Failed to create Zoho invoice");
  }
}

module.exports = {
  getAccessToken,        // ⭐ FIXED
  createZohoCustomer,
  createZohoInvoice
};
