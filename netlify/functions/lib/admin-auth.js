function isAuthorized(event) {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected) {
    return { ok: false, reason: "Missing ADMIN_API_KEY" };
  }

  const auth = event.headers.authorization || event.headers.Authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  if (!token || token !== expected) {
    return { ok: false, reason: "Unauthorized" };
  }

  return { ok: true };
}

module.exports = { isAuthorized };
