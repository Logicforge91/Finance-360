import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

export async function register({ request, store, maxBodyBytes, sessionSecret }) {
  const value = await readJsonBody(request, maxBodyBytes);
  const name = String(value.name || "").trim();
  const email = String(value.email || "").trim().toLowerCase();
  const password = String(value.password || "");
  const familyName = String(value.familyName || "").trim();
  const currency = String(value.currency || "INR").trim().toUpperCase();

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || !familyName) {
    throw HttpError.unprocessable("Name, valid email, password, and family name are required");
  }
  if (!/^[A-Z]{3}$/.test(currency)) throw HttpError.unprocessable("Currency must be a three-letter code");
  if (store.getUserByEmail(email)) throw HttpError.conflict("An account already exists for this email");

  const userId = `user-${randomUUID()}`;
  const memberId = `member-${randomUUID()}`;
  const workspaceId = `workspace-${randomUUID()}`;
  const passwordSalt = randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, passwordSalt);
  const member = {
    id: memberId,
    name,
    email,
    role: "Admin",
    status: "active",
    isOwner: true,
    access: { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true },
  };
  const workspace = {
    id: workspaceId,
    name: familyName,
    currency,
    members: [member],
    invitations: [],
    ownerId: memberId,
    dateFormat: "DD/MM/YYYY",
    defaultVisibility: "private",
    accounts: [],
    transactions: [],
    data: {},
    auditLog: [],
  };
  store.addUser({ id: userId, name, email, passwordSalt, passwordHash, memberId, workspaceId });
  store.addWorkspace(workspace);

  return { status: 201, body: { data: presentSession({ userId, memberId, workspaceId }, sessionSecret) } };
}

export async function login({ request, store, maxBodyBytes, sessionSecret }) {
  const value = await readJsonBody(request, maxBodyBytes);
  const email = String(value.email || "").trim().toLowerCase();
  const password = String(value.password || "");
  const user = store.getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) throw HttpError.unauthorized("Invalid email or password");
  return { status: 200, body: { data: presentSession(user, sessionSecret) } };
}

export function createSessionToken(session, secret) {
  const payload = {
    userId: session.userId || session.id,
    memberId: session.memberId,
    workspaceId: session.workspaceId,
    expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = encodePayload(payload);
  return `${encoded}.${sign(encoded, secret)}`;
}

export function verifySessionToken(token, secret) {
  if (typeof token !== "string" || !token) return null;
  const [encoded, providedSignature] = token.split(".");
  if (!encoded || !providedSignature) return null;
  const expectedSignature = sign(encoded, secret);
  const provided = Buffer.from(providedSignature);
  const expected = Buffer.from(expectedSignature);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload.userId || !payload.memberId || !payload.workspaceId || !Number.isFinite(payload.expiresAt) || payload.expiresAt <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password, salt, expectedHash) {
  if (!salt || !expectedHash) return false;
  const actual = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function presentSession(session, secret) {
  return {
    userId: session.userId || session.id,
    memberId: session.memberId,
    workspaceId: session.workspaceId,
    token: createSessionToken(session, secret),
  };
}

function encodePayload(payload) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}
