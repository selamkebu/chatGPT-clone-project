import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
// fail at startup instead of running without protection
if (!SECRET) throw new Error("JWT_SECRET environment variable is required");

// the token is a signed note saying "this is user X", valid for 7 days
export const createToken = (userId) =>
  jwt.sign({ userId }, SECRET, { expiresIn: "7d" });

// runs before protected routes: reads "Authorization: Bearer <token>"
export const requireAuth = (req, res, next) => {
  const [type, token] = (req.headers.authorization ?? "").split(" ");

  try {
    if (type !== "Bearer") throw new Error("missing token");
    // verify throws if the token was changed or has expired
    req.userId = jwt.verify(token, SECRET).userId;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Please log in again." });
  }
};
