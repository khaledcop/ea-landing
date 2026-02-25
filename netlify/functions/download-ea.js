const { parseLicenseToken } = require("./lib/license-token");
const { getSecurityRecord, hasSecurityStore } = require("./lib/security-store");

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const licenseKey = event.queryStringParameters?.license || "";
    if (!licenseKey) {
      return { statusCode: 400, body: JSON.stringify({ error: "Missing license" }) };
    }

    const payload = parseLicenseToken(licenseKey);
    if (!payload) {
      return { statusCode: 403, body: JSON.stringify({ error: "Invalid license" }) };
    }

    if (hasSecurityStore()) {
      const record = await getSecurityRecord(payload.sid);
      if (record?.revoked) {
        return { statusCode: 403, body: JSON.stringify({ error: record.revocationReason || "License revoked" }) };
      }
    }

    const fileUrl = process.env.EA_FILE_URL;
    if (!fileUrl) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "EA_FILE_URL is not configured" })
      };
    }

    return {
      statusCode: 302,
      headers: { Location: fileUrl }
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message || "Download request failed" })
    };
  }
};
