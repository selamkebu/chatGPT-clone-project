import db from "../../../../db/dbconfig.js";

const USER_LIMIT = Number(process.env.DAILY_USER_LIMIT) || 20;
const TOTAL_LIMIT = Number(process.env.DAILY_TOTAL_LIMIT) || 200;

const limitError = (message) =>
  Object.assign(new Error(message), { status: 429, isPublic: true });

// today's date in Pacific time, as YYYY-MM-DD ("en-CA" gives that format)
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(
    new Date(),
  );

// Counts one request, or throws if a limit has been reached
export const useOneRequest = async (userId) => {
  const date = today();

  // limit for the whole app (protects your free key)
  const [[total]] = await db.execute(
    "SELECT COALESCE(SUM(request_count), 0) AS used FROM daily_usage WHERE usage_date = ?",
    [date],
  );
  if (Number(total.used) >= TOTAL_LIMIT) {
    throw limitError(
      "The assistant has reached today's limit. Please try again tomorrow.",
    );
  }

  // make sure the user has a row for today
  await db.execute(
    "INSERT IGNORE INTO daily_usage (user_id, usage_date, request_count) VALUES (?, ?, 0)",
    [userId, date],
  );

  // check and add in ONE statement, so two quick requests can't both slip past
  const [result] = await db.execute(
    "UPDATE daily_usage SET request_count = request_count + 1 WHERE user_id = ? AND usage_date = ? AND request_count < ?",
    [userId, date, USER_LIMIT],
  );
  if (result.affectedRows === 0) {
    throw limitError(
      `You've used all ${USER_LIMIT} requests for today. Please try again tomorrow.`,
    );
  }
};
