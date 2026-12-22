import db from "../../../../db/dbconfig.js";
import { GoogleGenAI } from "@google/genai";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const createGeminiClient = () => {
  // If the key is missing from your environment (for example, .env wasn’t loaded or the variable name has a typo), it stops immediately with a clear message.
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  //   creates the client object from the @google/genai package, authenticated with your key.
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};
//gemini client object
const ai = createGeminiClient();

// this function will get the top recent conversations from the conversatiosn db

export const getRecentConversationRows = async (limit = 5) => {
  const normalizedLimit = Number.parseInt(limit, 10);
  //   checks if the limit passed is a number and not -ve and also sets the limit to 50 if it greater than 50
  const safeLimit =
    Number.isNaN(normalizedLimit) || normalizedLimit <= 0
      ? 5
      : Math.min(normalizedLimit, 50);

  const [rows] = await db.query(
    `SELECT id, role, content, created_at
     FROM conversations
     ORDER BY id DESC
     LIMIT ?`,
    [safeLimit],
  );
  return rows.reverse();
};

//this function receives chat history and the user question then sends these data to the ai model then receives the assistant's answer

const generateAssistantAnswer = async ({ chatHistory, question }) => {
  // Format history for Gemini to startChat
  const formattedHistory = chatHistory.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  //restrict the ai to be expert only in certain areas

  const SYSTEM_INSTRUCTION = `You are a health information assistant. Only answer questions about health and wellbeing: symptoms, common conditions, nutrition, exercise, sleep, mental wellbeing, medications in general terms, first aid, and healthy habits.

If the user asks about anything unrelated to health, politely decline in one sentence and invite them to ask a health question instead. Do not answer the off-topic question, even partly.

Safety rules:
- You provide general information, not a diagnosis or a prescription. Encourage seeing a doctor or pharmacist for personal medical decisions, persistent or worsening symptoms, and medication doses.
- If the user describes a possible emergency (chest pain, trouble breathing, stroke signs, severe bleeding, poisoning, thoughts of self-harm), tell them to contact local emergency services or go to the nearest hospital right away.
- If someone seems distressed or mentions self-harm, respond with care and encourage them to reach out to a trusted person or a crisis line. Do not just refuse.

Greetings and short follow-ups that continue a health conversation are fine. Keep answers clear, calm and concise.`;

  // create a chat session object that remembers the earlier conversation, so Gemini can answer our new question with context.
  const chat = ai.chats.create({
    model: GEMINI_MODEL,
    config: { maxOutputTokens: 1024, systemInstruction: SYSTEM_INSTRUCTION }, //limits how long the reply can be
    history: formattedHistory,
  });

  // gets the assistant's answer for the user question
  const answer = await chat.sendMessage({ message: question });
  // console.log(answer.usageMetadata.totalTokenCount);
  return {
    content: answer.text,
    totalTextCount: answer.usageMetadata.totalTokenCount,
  };
};

//gets the user's or assistant's conversation from the database based on the given row ID
const getMessageById = async (messageId) => {
  const [rows] = await db.execute(
    "SELECT id, role, content, token_count, created_at FROM conversations WHERE id = ? LIMIT 1",
    [messageId],
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    tokenCount: Number(rows[0].token_count || 0),
    createdAt: rows[0].created_at,
  };
};

export const createConversationService = async (question) => {
  // validation
  if (!question?.trim()) {
    const error = new Error("question can not be empty");
    error.status = 400;
    throw error;
  }
  // get the history BEFORE saving the new question, so it isn't sent twice
  const chatHistory = await getRecentConversationRows(5);

  // save the user's question on the DB
  const [userRow] = await db.execute(
    "INSERT INTO conversations (role, content) VALUES (?, ?)",
    ["user", question],
  );

  // ask Gemini by passing the previous chat history and the user's question then get the answer
  const { content, totalTextCount } = await generateAssistantAnswer({
    chatHistory,
    question,
  });

  // save the assistant's reply
  const [assistantRow] = await db.execute(
    "INSERT INTO conversations (role, content,token_count) VALUES (?, ?, ?)",
    ["assistant", content, totalTextCount],
  );

  //fetch the user's and assistance's conversation from the database
  const userConversation = await getMessageById(userRow.insertId);
  const assistantConversation = await getMessageById(assistantRow.insertId);
  return { userConversation, assistantConversation };
};
