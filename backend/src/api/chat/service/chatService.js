import db from "../../../../db/dbconfig.js";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "./systemInstruction.js";
import { useOneRequest } from "./usageService.js";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const HISTORY_LIMIT = 6; // 3 question-and-answer pairs
const MAX_QUESTION_LENGTH = 2000; // long questions use up tokens

// fail at startup if the key is missing
const createGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};
const ai = createGeminiClient();

// errors made here are safe to show to the user
const publicError = (status, message) =>
  Object.assign(new Error(message), { status, isPublic: true });

// The chat must exist AND belong to this user. Someone else's chat gets the
// same 404 as a missing one, so ids reveal nothing.
const assertOwnsConversation = async (id, userId) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw publicError(400, "invalid conversation id");
  }
  const [rows] = await db.execute(
    "SELECT id FROM conversations WHERE id = ? AND user_id = ?",
    [id, userId],
  );
  if (!rows[0]) throw publicError(404, "conversation not found");
};

export const getConversations = async (userId, search = "") => {
  // % and _ are wildcards in LIKE, so escape them to search them literally
  const escaped = search.trim().replace(/[\\%_]/g, "\\$&");
  const pattern = `%${escaped}%`; // "contains"; an empty search matches all

  // only this user's chats, matching by title OR by any message
  const [rows] = await db.execute(
    `SELECT c.id, c.title FROM conversations c
     WHERE c.user_id = ?
       AND (c.title LIKE ?
         OR EXISTS (SELECT 1 FROM messages m
                    WHERE m.conversation_id = c.id AND m.content LIKE ?))
     ORDER BY c.updated_at DESC, c.id DESC`,
    [userId, pattern, pattern],
  );
  return rows;
};

export const renameConversation = async (id, userId, title) => {
  await assertOwnsConversation(id, userId);
  if (typeof title !== "string" || !title.trim()) {
    throw publicError(400, "title can not be empty");
  }
  // the column holds 100 characters
  const cleanTitle = Array.from(title.trim()).slice(0, 100).join("");
  await db.execute("UPDATE conversations SET title = ? WHERE id = ?", [
    cleanTitle,
    id,
  ]);
  return { id, title: cleanTitle };
};

export const deleteConversation = async (id, userId) => {
  await assertOwnsConversation(id, userId);
  // its messages are removed too, because of ON DELETE CASCADE
  await db.execute("DELETE FROM conversations WHERE id = ?", [id]);
};

export const getMessages = async (conversationId, userId) => {
  await assertOwnsConversation(conversationId, userId);
  const [rows] = await db.execute(
    "SELECT id, role, content FROM messages WHERE conversation_id = ? ORDER BY id",
    [conversationId],
  );
  return rows;
};

// Recent messages of a chat, oldest first.
// beforeId (optional) returns only messages older than that message.
const getHistory = async (
  conversationId,
  beforeId = Number.MAX_SAFE_INTEGER,
) => {
  // db.query, because db.execute often rejects a ? inside LIMIT
  const [rows] = await db.query(
    "SELECT role, content FROM messages WHERE conversation_id = ? AND id < ? ORDER BY id DESC LIMIT ?",
    [conversationId, beforeId, HISTORY_LIMIT],
  );
  return rows.reverse();
};

// Asks Gemini and passes the reply on piece by piece.
// "signal" becomes aborted when the user presses stop.
const generateAssistantAnswer = async ({
  chatHistory,
  question,
  onChunk,
  signal,
}) => {
  const chat = ai.chats.create({
    model: GEMINI_MODEL,
    config: {
      maxOutputTokens: 1024, // caps the reply length
      systemInstruction: SYSTEM_INSTRUCTION,
      abortSignal: signal, // lets us cancel the request
    },
    // Gemini calls the assistant role "model"
    history: chatHistory.map((row) => ({
      role: row.role === "assistant" ? "model" : "user",
      parts: [{ text: row.content }],
    })),
  });

  let content = ""; // everything received so far
  let tokenCount = 0;

  try {
    const stream = await chat.sendMessageStream({ message: question });
    for await (const chunk of stream) {
      if (signal.aborted) break;
      if (chunk.text) {
        content += chunk.text;
        onChunk(chunk.text);
      }
      tokenCount = chunk.usageMetadata?.totalTokenCount ?? tokenCount;
    }
  } catch (error) {
    // stopping throws an error too, and that one is expected
    if (!signal.aborted) throw error;
  }

  if (!content) {
    throw signal.aborted
      ? publicError(
          409,
          "Stopped before the reply started. Nothing was changed.",
        )
      : publicError(
          502,
          "No answer was generated. Please rephrase and try again.",
        );
  }
  return { content, tokenCount }; // after a stop, this is the partial reply
};

// saves the chat (if new), question and answer together, or nothing at all
const saveExchange = async ({
  userId,
  conversationId,
  question,
  content,
  tokenCount,
}) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    let id = conversationId;
    const title = Array.from(question).slice(0, 60).join("");
    if (!id) {
      // a new chat is owned by the person asking
      const [result] = await connection.execute(
        "INSERT INTO conversations (user_id, title) VALUES (?, ?)",
        [userId, title],
      );
      id = result.insertId;
    } else {
      await connection.execute(
        "UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [id],
      );
    }

    const insert =
      "INSERT INTO messages (conversation_id, role, content, token_count) VALUES (?, ?, ?, ?)";
    const [user] = await connection.execute(insert, [id, "user", question, 0]);
    const [assistant] = await connection.execute(insert, [
      id,
      "assistant",
      content,
      tokenCount,
    ]);

    const [[conversation]] = await connection.execute(
      "SELECT id, title FROM conversations WHERE id = ?",
      [id],
    );
    await connection.commit();

    return {
      conversation,
      userMessage: { id: user.insertId, role: "user", content: question },
      assistantMessage: { id: assistant.insertId, role: "assistant", content },
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const sendMessage = async ({
  userId,
  question,
  conversationId,
  onChunk,
  signal,
}) => {
  if (typeof question !== "string" || !question.trim()) {
    throw publicError(400, "question can not be empty");
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    throw publicError(
      400,
      `Please keep questions under ${MAX_QUESTION_LENGTH} characters.`,
    );
  }
  const id = conversationId ?? null;
  if (id !== null) await assertOwnsConversation(id, userId);

  // ask Gemini first, so a failed request saves nothing
  const chatHistory = id ? await getHistory(id) : [];
  await useOneRequest(userId); // count it just before calling Gemini
  const answer = await generateAssistantAnswer({
    chatHistory,
    question,
    onChunk,
    signal,
  });

  return saveExchange({ userId, conversationId: id, question, ...answer });
};

export const regenerateReply = async ({
  userId,
  conversationId,
  onChunk,
  signal,
}) => {
  await assertOwnsConversation(conversationId, userId);

  // the last two messages are the question and the reply to replace
  const [[reply, question]] = await db.execute(
    "SELECT id, role, content FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 2",
    [conversationId],
  );
  if (reply?.role !== "assistant" || question?.role !== "user") {
    throw publicError(400, "there is no reply to regenerate");
  }

  // history stops before the question, so it isn't sent twice
  const chatHistory = await getHistory(conversationId, question.id);
  await useOneRequest(userId); // count it just before calling Gemini
  const { content, tokenCount } = await generateAssistantAnswer({
    chatHistory,
    question: question.content,
    onChunk,
    signal,
  });

  // overwrite the old reply only after a new one exists
  await db.execute(
    "UPDATE messages SET content = ?, token_count = ? WHERE id = ?",
    [content, tokenCount, reply.id],
  );
  return { assistantMessage: { id: reply.id, role: "assistant", content } };
};
