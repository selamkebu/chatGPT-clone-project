import express from "express";
import chatRouter from "./chat/chatRoutes.js";
import authRouter from "./auth/authRoutes.js";
import { requireAuth } from "../middleware/auth.js";

const mainRouter = express.Router();

mainRouter.use("/auth", authRouter); // open to everyone
mainRouter.use("/chat", requireAuth, chatRouter); // logged-in users only

export default mainRouter;
