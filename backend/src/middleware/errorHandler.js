/** Answers for any error a route did not handle itself. Express passes async errors here too. */
// Express recognises error handlers by their four parameters
export const errorHandler = (error, req, res, next) => {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: error.message });
  }
  // set by Express for bad requests, such as a body that is too large
  if (error.expose) return res.status(error.status).json({ message: error.message });

  console.error(`${req.method} ${req.originalUrl.split("?")[0]}:`, error);
  res.status(500).json({ message: "Internal Server Error" });
};
