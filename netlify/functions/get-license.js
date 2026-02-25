const Stripe = require("stripe");
const { createLicenseToken } = require("./lib/license-token");
const { ensureSecurityRecord, hasSecurityStore } = require("./lib/security-store");

function getStripe() {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error("Missing STRIPE_SECRET_KEY");
  return new Stripe(secret);
}

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const sessionId = event.queryStringParameters?.session_id;
    if (!sessionId) {
      return { statusCode: 400, body: JSON.stringify({ error: "Missing session_id" }) };
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return { statusCode: 402, body: JSON.stringify({ error: "Payment not completed" }) };
    }

    const email = session.customer_details?.email || session.customer_email || "";
    const licenseKey = createLicenseToken({ sessionId: session.id, email });

    if (hasSecurityStore()) {
      await ensureSecurityRecord({ sessionId: session.id, email });
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        licenseKey,
        email,
        downloadUrl: `/.netlify/functions/download-ea?license=${encodeURIComponent(licenseKey)}`
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message || "Unable to get license" })
    };
  }
};
