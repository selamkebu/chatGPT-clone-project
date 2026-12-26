import {
  getConversations,
  getMessages,
  sendMessage,
  regenerateReply,
  renameConversation,
  deleteConversation,
} from "../service/chatService.js";

// Replies being generated right now, so the stop button can find them
const activeRequests = new Map();

// Shared by "send" and "regenerate": streams one JSON object per line
const streamResponse = async (req, res, job) => {
  // the user id is part of the key, so you can only stop your own replies
  const requestId = `${req.userId}:${req.body?.requestId}`;
  const abortController = new AbortController();
  activeRequests.set(requestId, abortController);

  const send = (event) => res.write(JSON.stringify(event) + "\n");

  // headers wait for the first piece, so early errors keep their status code
  const startStream = () => {
    if (!res.headersSent) {
      res.status(200).set("Content-Type", "application/x-ndjson");
    }
  };

  try {
    const data = await job({
      signal: abortController.signal,
      onChunk: (text) => {
        startStream();
        send({ type: "chunk", text });
      },
    });
    startStream();
    send({ type: "done", data });
    res.end();
  } catch (error) {
    if (!res.headersSent) throw error; // errorHandler takes care of it

    console.error(error);
    send({
      type: "error",
      message: "The reply was interrupted. Please try again.",
    });
    res.end();
  } finally {
    activeRequests.delete(requestId); // always clean up
  }
};

// req.userId comes from requireAuth, never from the browser's request body
export const getConversationsController = async (req, res) => {
  const { search } = req.query;
  const data = await getConversations(
    req.userId,
    typeof search === "string" ? search : "",
  );
  res.json({ success: true, data });
};

export const getMessagesController = async (req, res) => {
  const data = await getMessages(Number(req.params.id), req.userId);
  res.json({ success: true, data });
};

export const sendMessageController = async (req, res) => {
  const { question, conversationId } = req.body ?? {};
  await streamResponse(req, res, (options) =>
    sendMessage({ userId: req.userId, question, conversationId, ...options }),
  );
};

export const regenerateController = async (req, res) => {
  const conversationId = Number(req.params.id);
  await streamResponse(req, res, (options) =>
    regenerateReply({ userId: req.userId, conversationId, ...options }),
  );
};

export const stopController = (req, res) => {
  activeRequests.get(`${req.userId}:${req.params.requestId}`)?.abort();
  res.json({ success: true });
};

export const renameController = async (req, res) => {
  const data = await renameConversation(
    Number(req.params.id),
    req.userId,
    req.body?.title,
  );
  res.json({ success: true, data });
};

export const deleteController = async (req, res) => {
  await deleteConversation(Number(req.params.id), req.userId);
  res.json({ success: true });
};
