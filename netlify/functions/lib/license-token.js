const crypto = require("node:crypto");

function b64urlEncode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function b64urlDecode(value) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
}

function sign(payload, secret) {
  const encoded = b64urlEncode(payload);
  const signature = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

function verify(token, secret) {
  const [encoded, signature] = String(token || "").split(".");
  if (!encoded || !signature) return null;

  const expected = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  const valid = crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!valid) return null;

  return b64urlDecode(encoded);
}

function getSecret() {
  const secret = process.env.LICENSE_SIGNING_SECRET;
  if (!secret) {
    throw new Error("Missing LICENSE_SIGNING_SECRET");
  }
  return secret;
}

function createLicenseToken({ sessionId, email }) {
  const payload = {
    type: "license",
    sid: sessionId,
    email,
    iat: Date.now()
  };
  return sign(payload, getSecret());
}

function parseLicenseToken(token) {
  const payload = verify(token, getSecret());
  if (!payload || payload.type !== "license" || !payload.sid) return null;
  return payload;
}

function createActivationToken({ sessionId, accountId }) {
  const payload = {
    type: "activation",
    sid: sessionId,
    accountId,
    iat: Date.now()
  };
  return sign(payload, getSecret());
}

function parseActivationToken(token) {
  const payload = verify(token, getSecret());
  if (!payload || payload.type !== "activation") return null;
  return payload;
}

module.exports = {
  createActivationToken,
  createLicenseToken,
  parseActivationToken,
  parseLicenseToken
};
