import express from "express";
import {
  getConversationsController,
  getMessagesController,
  sendMessageController,
  regenerateController,
  stopController,
} from "./controller/chatController.js";

const chatRouter = express.Router();

// every path below starts with /api/chat
chatRouter.get("/conversations", getConversationsController); // sidebar list
chatRouter.get("/conversations/:id/messages", getMessagesController); // open a chat
chatRouter.post("/messages", sendMessageController); // ask a new question
chatRouter.post("/conversations/:id/regenerate", regenerateController); // redo the last reply
chatRouter.post("/requests/:requestId/stop", stopController); // stop a reply in progress

export default chatRouter;
