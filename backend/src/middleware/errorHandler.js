// Express knows this is an error handler because it takes 4 arguments
export const errorHandler = (err, req, res, next) => {
  console.error(err); // full details stay on the server
  const status = err.status || 500;

  let message = "Something went wrong. Please try again.";
  if (status === 429) {
    message = "The request limit was reached. Please try again later.";
  } else if (err.isPublic) {
    message = err.message;
  }

  res.status(status).json({ success: false, message });
};
