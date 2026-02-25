const { getStore } = require("@netlify/blobs");

const STORE_NAME = "autosniper_license_security";

function nowIso() {
  return new Date().toISOString();
}

function getStoreConfig() {
  const siteID = process.env.BLOB_STORE_SITE_ID || process.env.SITE_ID;
  const token = process.env.BLOB_STORE_TOKEN || "";
  return { siteID, token };
}

function hasSecurityStore() {
  const { siteID, token } = getStoreConfig();
  return Boolean(siteID && token);
}

function getSecurityStore() {
  const { siteID, token } = getStoreConfig();
  if (!siteID || !token) {
    throw new Error("Security store is not configured. Set BLOB_STORE_SITE_ID and BLOB_STORE_TOKEN.");
  }

  return getStore({
    name: STORE_NAME,
    siteID,
    token
  });
}

async function getSecurityRecord(sessionId) {
  const store = getSecurityStore();
  return store.get(`sid:${sessionId}`, { type: "json" });
}

async function ensureSecurityRecord({ sessionId, email }) {
  const store = getSecurityStore();
  const key = `sid:${sessionId}`;
  const current = await store.get(key, { type: "json" });
  if (current) return current;

  const created = {
    sessionId,
    email: email || "",
    accountId: null,
    revoked: false,
    revocationReason: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  await store.setJSON(key, created);
  return created;
}

async function setBoundAccount({ sessionId, accountId }) {
  const store = getSecurityStore();
  const key = `sid:${sessionId}`;
  const current = (await store.get(key, { type: "json" })) || {
    sessionId,
    email: "",
    accountId: null,
    revoked: false,
    revocationReason: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  if (current.revoked) {
    return { ok: false, reason: current.revocationReason || "License is revoked." };
  }

  if (current.accountId && String(current.accountId) !== String(accountId)) {
    return { ok: false, reason: "License already bound to a different account." };
  }

  current.accountId = String(accountId);
  current.updatedAt = nowIso();
  await store.setJSON(key, current);
  return { ok: true, record: current };
}

async function revokeBySession({ sessionId, reason }) {
  const store = getSecurityStore();
  const key = `sid:${sessionId}`;
  const current = (await store.get(key, { type: "json" })) || {
    sessionId,
    email: "",
    accountId: null,
    revoked: false,
    revocationReason: null,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  current.revoked = true;
  current.revocationReason = reason || "Revoked by admin";
  current.updatedAt = nowIso();
  await store.setJSON(key, current);
  return current;
}

async function unrevokeBySession({ sessionId }) {
  const store = getSecurityStore();
  const key = `sid:${sessionId}`;
  const current = await store.get(key, { type: "json" });
  if (!current) return null;

  current.revoked = false;
  current.revocationReason = null;
  current.updatedAt = nowIso();
  await store.setJSON(key, current);
  return current;
}

async function resetBindingBySession({ sessionId }) {
  const store = getSecurityStore();
  const key = `sid:${sessionId}`;
  const current = await store.get(key, { type: "json" });
  if (!current) return null;

  current.accountId = null;
  current.updatedAt = nowIso();
  await store.setJSON(key, current);
  return current;
}

module.exports = {
  ensureSecurityRecord,
  getSecurityRecord,
  hasSecurityStore,
  resetBindingBySession,
  revokeBySession,
  setBoundAccount,
  unrevokeBySession
};
