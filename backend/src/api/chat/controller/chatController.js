import {
  getConversations,
  getMessages,
  sendMessage,
  regenerateReply,
  renameConversation,
  deleteConversation
} from "../service/chatService.js";

// Replies being generated right now: requestId -> AbortController.
// The stop request arrives separately, so it looks up the reply here.
const activeRequests = new Map();

// Shared by "send" and "regenerate": runs the job and streams its result
// to the browser as one JSON object per line.
const streamResponse = async (req, res, job) => {
  const requestId = req.body?.requestId; // created by the browser
  const abortController = new AbortController(); // the "cancel switch"
  activeRequests.set(requestId, abortController);

  const send = (event) => res.write(JSON.stringify(event) + "\n");

  // Headers are set only when there is something to send. Until then,
  // an error can still be returned with a normal status code.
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
    send({ type: "done", data }); // includes the saved messages
    res.end();
  } catch (error) {
    if (!res.headersSent) throw error; // errorHandler takes care of it

    // failed halfway: the status can't change anymore, so send an error line
    console.error(error);
    send({
      type: "error",
      message: "The reply was interrupted. Please try again.",
    });
    res.end();
  } finally {
    activeRequests.delete(requestId); // always clean up, or the Map keeps growing
  }
};

// Express 5 passes errors from async handlers to errorHandler automatically
export const getConversationsController = async (req, res) => {
  // reads ?search=... from the URL (ignored unless it is plain text)
  const { search } = req.query;
  const data = await getConversations(typeof search === "string" ? search : "");
  res.json({ success: true, data });
};

export const getMessagesController = async (req, res) => {
  // URL params are strings, so convert to a number
  const data = await getMessages(Number(req.params.id));
  res.json({ success: true, data });
};

export const sendMessageController = async (req, res) => {
  // conversationId is null for a new chat
  const { question, conversationId } = req.body ?? {};
  await streamResponse(req, res, (options) =>
    sendMessage({ question, conversationId, ...options }),
  );
};

export const regenerateController = async (req, res) => {
  const conversationId = Number(req.params.id);
  await streamResponse(req, res, (options) =>
    regenerateReply({ conversationId, ...options }),
  );
};

export const stopController = (req, res) => {
  // ?. means: do nothing if the reply has already finished
  activeRequests.get(req.params.requestId)?.abort();
  res.json({ success: true });
};


// PATCH: change only the title
export const renameController = async (req, res) => {
  const data = await renameConversation(Number(req.params.id), req.body?.title);
  res.json({ success: true, data });
};

export const deleteController = async (req, res) => {
  await deleteConversation(Number(req.params.id));
  res.json({ success: true });
};