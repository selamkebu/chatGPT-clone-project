import express from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "../../middleware/auth.js";
import {
  registerController,
  loginController,
  meController,
} from "./controller/authController.js";

const authRouter = express.Router();

// slows down password guessing: 10 tries per 15 minutes from one address
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { success: false, message: "Too many attempts. Try again later." },
});

// every path below starts with /api/auth
authRouter.post("/register", limiter, registerController);
authRouter.post("/login", limiter, loginController);
authRouter.get("/me", requireAuth, meController);

export default authRouter;
