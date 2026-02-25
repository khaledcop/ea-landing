const { isAuthorized } = require("./lib/admin-auth");
const { parseLicenseToken } = require("./lib/license-token");
const { hasSecurityStore, revokeBySession } = require("./lib/security-store");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const auth = isAuthorized(event);
  if (!auth.ok) {
    return { statusCode: 401, body: JSON.stringify({ error: auth.reason }) };
  }

  if (!hasSecurityStore()) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Security store not configured" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const licenseKey = String(body.licenseKey || "").trim();
    const reason = String(body.reason || "Revoked by admin").trim();
    const parsed = parseLicenseToken(licenseKey);

    if (!parsed) {
      return { statusCode: 404, body: JSON.stringify({ ok: false, error: "Invalid license" }) };
    }

    const record = await revokeBySession({ sessionId: parsed.sid, reason });
    return { statusCode: 200, body: JSON.stringify({ ok: true, record }) };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ ok: false, error: error.message || "Revoke failed" }) };
  }
};
