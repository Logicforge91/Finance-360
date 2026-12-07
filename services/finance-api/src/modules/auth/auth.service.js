import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

export async function register({ request, store, maxBodyBytes }) {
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

  return { status: 201, body: { data: presentSession({ userId, memberId, workspaceId }) } };
}

export async function login({ request, store, maxBodyBytes }) {
  const value = await readJsonBody(request, maxBodyBytes);
  const email = String(value.email || "").trim().toLowerCase();
  const password = String(value.password || "");
  const user = store.getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) throw HttpError.unauthorized("Invalid email or password");
  return { status: 200, body: { data: presentSession(user) } };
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

function presentSession(session) {
  return { userId: session.userId || session.id, memberId: session.memberId, workspaceId: session.workspaceId };
}
