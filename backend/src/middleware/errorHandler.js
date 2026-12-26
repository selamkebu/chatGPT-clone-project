export const errorHandler = (err, req, res, next) => {
  console.error(err); // full details stay on the server
  const status = err.status || 500;

  let message = "Something went wrong. Please try again.";
  if (err.isPublic) {
    message = err.message; // our own messages
  } else if (status === 429) {
    message = "The request limit was reached. Please try again later."; // from Gemini
  }

  res.status(status).json({ success: false, message });
};
