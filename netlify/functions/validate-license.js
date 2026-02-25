const {
  createActivationToken,
  parseActivationToken,
  parseLicenseToken
} = require("./lib/license-token");
const {
  getSecurityRecord,
  hasSecurityStore,
  setBoundAccount
} = require("./lib/security-store");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const payload = JSON.parse(event.body || "{}");
    const licenseKey = String(payload.licenseKey || "").trim();
    const accountId = String(payload.accountId || "").trim();
    const activationToken = String(payload.activationToken || "").trim();

    if (!licenseKey || !accountId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ valid: false, reason: "licenseKey and accountId are required" })
      };
    }

    const licensePayload = parseLicenseToken(licenseKey);
    if (!licensePayload) {
      return { statusCode: 403, body: JSON.stringify({ valid: false, reason: "Invalid license" }) };
    }

    if (hasSecurityStore()) {
      const record = await getSecurityRecord(licensePayload.sid);

      if (record?.revoked) {
        return {
          statusCode: 403,
          body: JSON.stringify({ valid: false, reason: record.revocationReason || "License revoked" })
        };
      }

      const bound = await setBoundAccount({ sessionId: licensePayload.sid, accountId });
      if (!bound.ok) {
        return {
          statusCode: 403,
          body: JSON.stringify({ valid: false, reason: bound.reason })
        };
      }

      const expectedActivationToken = createActivationToken({
        sessionId: licensePayload.sid,
        accountId
      });

      if (activationToken && activationToken !== expectedActivationToken) {
        return {
          statusCode: 403,
          body: JSON.stringify({ valid: false, reason: "Activation token mismatch" })
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify({
          valid: true,
          mode: activationToken ? "validated" : "activated",
          accountId,
          activationToken: expectedActivationToken,
          checkedAt: new Date().toISOString()
        })
      };
    }

    if (activationToken) {
      const activationPayload = parseActivationToken(activationToken);
      const isValidActivation =
        activationPayload &&
        activationPayload.sid === licensePayload.sid &&
        String(activationPayload.accountId) === accountId;

      if (!isValidActivation) {
        return {
          statusCode: 403,
          body: JSON.stringify({ valid: false, reason: "Activation token does not match account/license" })
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify({
          valid: true,
          mode: "validated",
          accountId,
          checkedAt: new Date().toISOString()
        })
      };
    }

    const newActivationToken = createActivationToken({
      sessionId: licensePayload.sid,
      accountId
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        valid: true,
        mode: "activated",
        accountId,
        activationToken: newActivationToken,
        checkedAt: new Date().toISOString()
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ valid: false, reason: error.message || "Validation failed" })
    };
  }
};
