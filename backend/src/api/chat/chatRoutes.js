import express from 'express';
import {createConversationController, getConversationController} from './controller/chatController.js'

const chatRouter=express.Router();

// app/chat/conversations
chatRouter.post('/conversations',createConversationController);

chatRouter.get("/conversations", getConversationController);



export default chatRouter;


