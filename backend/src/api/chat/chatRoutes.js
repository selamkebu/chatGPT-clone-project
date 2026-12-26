import express from "express";
import {
  getConversationsController,
  getMessagesController,
  sendMessageController,
  regenerateController,
  stopController,
  renameController,
  deleteController,
} from "./controller/chatController.js";

const chatRouter = express.Router();

// every path below starts with /api/chat
chatRouter.get("/conversations", getConversationsController); // sidebar list
chatRouter.get("/conversations/:id/messages", getMessagesController); // open a chat
chatRouter.post("/messages", sendMessageController); // ask a new question
chatRouter.post("/conversations/:id/regenerate", regenerateController); // redo the last reply
chatRouter.post("/requests/:requestId/stop", stopController); // stop a reply in progress
chatRouter.patch("/conversations/:id", renameController); // change the title
chatRouter.delete("/conversations/:id", deleteController); // remove a chat

export default chatRouter;
