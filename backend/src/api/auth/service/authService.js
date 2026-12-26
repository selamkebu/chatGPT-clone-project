import bcrypt from "bcryptjs";
import db from "../../../../db/dbconfig.js";
import { createToken } from "../../../middleware/auth.js";

// errors made here are safe to show to the user
const publicError = (status, message) =>
  Object.assign(new Error(message), { status, isPublic: true });

// "A@Mail.com " and "a@mail.com" must be the same account
const cleanEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

export const register = async ({ name, email, password }) => {
  const userName = typeof name === "string" ? name.trim() : "";
  const userEmail = cleanEmail(email);

  if (!userName || userName.length > 50) {
    throw publicError(400, "Enter a name of up to 50 characters.");
  }
  if (userEmail.length > 255 || !/^\S+@\S+\.\S+$/.test(userEmail)) {
    throw publicError(400, "Enter a valid email address.");
  }
  // bcrypt only reads the first 72 bytes of a password
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    throw publicError(400, "Password must be 8 to 72 characters.");
  }

  // never store the password itself, only its hash
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const [result] = await db.execute(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [userName, userEmail, passwordHash],
    );
    const user = { id: result.insertId, name: userName, email: userEmail };
    return { user, token: createToken(user.id) };
  } catch (error) {
    // the UNIQUE rule on email rejected it
    if (error.code === "ER_DUP_ENTRY") {
      throw publicError(409, "That email is already registered.");
    }
    throw error;
  }
};

export const login = async ({ email, password }) => {
  const [rows] = await db.execute(
    "SELECT id, name, email, password_hash FROM users WHERE email = ?",
    [cleanEmail(email)],
  );
  const user = rows[0];
  const matches =
    user &&
    typeof password === "string" &&
    (await bcrypt.compare(password, user.password_hash));

  // same message for both cases, so login doesn't reveal who has an account
  if (!matches) throw publicError(401, "Wrong email or password.");

  return {
    user: { id: user.id, name: user.name, email: user.email },
    token: createToken(user.id),
  };
};

export const getUser = async (id) => {
  const [rows] = await db.execute(
    "SELECT id, name, email FROM users WHERE id = ?",
    [id],
  );
  if (!rows[0]) throw publicError(401, "Please log in again.");
  return rows[0];
};
