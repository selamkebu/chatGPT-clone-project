import db from "../../../../db/dbconfig.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
// only recent messages are sent to Gemini, to save free-tier tokens
const HISTORY_LIMIT = 6; // 3 question-and-answer pairs

// fail at startup if the key is missing
const createGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};
const ai = createGeminiClient();

// limits what the assistant will answer (keep your existing text here)
const SYSTEM_INSTRUCTION = `You are a health information assistant. Only answer questions about health and wellbeing: symptoms, common conditions, nutrition, exercise, sleep, mental wellbeing, medications in general terms, first aid, and healthy habits.

If the user asks about anything unrelated to health, politely decline in one sentence and invite them to ask a health question instead. Do not answer the off-topic question, even partly.

Safety rules:
- You provide general information, not a diagnosis or a prescription. Encourage seeing a doctor or pharmacist for personal medical decisions, persistent or worsening symptoms, and medication doses.
- If the user describes a possible emergency (chest pain, trouble breathing, stroke signs, severe bleeding, poisoning, thoughts of self-harm), tell them to contact local emergency services or go to the nearest hospital right away.
- If someone seems distressed or mentions self-harm, respond with care and encourage them to reach out to a trusted person or a crisis line. Do not just refuse.

Greetings and short follow-ups that continue a health conversation are fine. Keep answers clear, calm and concise.`;

// errors made here are safe to show to the user
const publicError = (status, message) =>
  Object.assign(new Error(message), { status, isPublic: true });

const assertConversationExists = async (id) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw publicError(400, "invalid conversation id");
  }
  // the ? placeholder protects against SQL injection
  const [rows] = await db.execute("SELECT id FROM conversations WHERE id = ?", [
    id,
  ]);
  if (!rows[0]) throw publicError(404, "conversation not found");
};

// Returns the sidebar list, filtered by the search text if there is one
export const getConversations = async (search = "") => {
  // % and _ are wildcards in LIKE, so escape them to search them literally
  const escaped = search.trim().replace(/[\\%_]/g, "\\$&");
  const pattern = `%${escaped}%`; // "contains"; an empty search matches all

  // a chat matches if its title OR any of its messages contains the text.
  // EXISTS lists each chat once, even when many messages match
  const [rows] = await db.execute(
    `SELECT c.id, c.title FROM conversations c
     WHERE c.title LIKE ?
        OR EXISTS (SELECT 1 FROM messages m
                   WHERE m.conversation_id = c.id AND m.content LIKE ?)
     ORDER BY c.updated_at DESC, c.id DESC`,
    [pattern, pattern],
  );
  return rows;
};

export const getMessages = async (conversationId) => {
  await assertConversationExists(conversationId);
  const [rows] = await db.execute(
    "SELECT id, role, content FROM messages WHERE conversation_id = ? ORDER BY id",
    [conversationId],
  );
  return rows;
};

// Recent messages of a chat, oldest first (that's the order Gemini needs).
// beforeId (optional) returns only messages older than that message.
const getHistory = async (
  conversationId,
  beforeId = Number.MAX_SAFE_INTEGER,
) => {
  // newest first + LIMIT picks the latest ones; db.query handles "LIMIT ?"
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
      if (signal.aborted) break; // stop was pressed
      if (chunk.text) {
        content += chunk.text;
        onChunk(chunk.text);
      }
      // the token total comes with the chunks; keep the latest one
      tokenCount = chunk.usageMetadata?.totalTokenCount ?? tokenCount;
    }
  } catch (error) {
    // cancelling throws an error too, and that one is expected
    if (!signal.aborted) throw error;
  }

  // nothing to save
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

// Transaction: saves the chat (if new), question and answer together, or nothing
const saveExchange = async ({
  conversationId,
  question,
  content,
  tokenCount,
}) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    let id = conversationId;
    // Array.from avoids cutting an emoji in half
    const title = Array.from(question).slice(0, 60).join("");
    if (!id) {
      // new chat
      const [result] = await connection.execute(
        "INSERT INTO conversations (title) VALUES (?)",
        [title],
      );
      id = result.insertId;
    } else {
      // existing chat: move it to the top of the list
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
    await connection.rollback(); // undo everything
    throw error;
  } finally {
    connection.release(); // always return the connection to the pool
  }
};

export const sendMessage = async ({
  question,
  conversationId,
  onChunk,
  signal,
}) => {
  if (typeof question !== "string" || !question.trim()) {
    throw publicError(400, "question can not be empty");
  }
  const id = conversationId ?? null; // null means new chat
  if (id !== null) await assertConversationExists(id);

  // ask Gemini first, so a failed request saves nothing
  const chatHistory = id ? await getHistory(id) : [];
  const answer = await generateAssistantAnswer({
    chatHistory,
    question,
    onChunk,
    signal,
  });

  return saveExchange({ conversationId: id, question, ...answer });
};

export const regenerateReply = async ({ conversationId, onChunk, signal }) => {
  await assertConversationExists(conversationId);

  // newest first, so: the reply to replace, then its question
  const [[reply, question]] = await db.execute(
    "SELECT id, role, content FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 2",
    [conversationId],
  );
  if (reply?.role !== "assistant" || question?.role !== "user") {
    throw publicError(400, "there is no reply to regenerate");
  }

  // history stops before the question, so it isn't sent twice
  const chatHistory = await getHistory(conversationId, question.id);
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

export const renameConversation = async (id, title) => {
  await assertConversationExists(id); // 404 if it isn't there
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

export const deleteConversation = async (id) => {
  await assertConversationExists(id);
  // its messages are removed too, because of ON DELETE CASCADE
  await db.execute("DELETE FROM conversations WHERE id = ?", [id]);
};