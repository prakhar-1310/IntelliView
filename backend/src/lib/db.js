import mongoose from "mongoose";
import { ENV } from "./env.js";

export const connectDB = async () => {
  const { connection } = await mongoose.connect(ENV.DB_URL);
  console.log("Connected to DB:", connection.host);
};
