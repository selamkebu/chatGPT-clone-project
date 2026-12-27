import "dotenv/config"; //to read the .env varables
import express from "express";
import db from "./db/dbconfig.js";
import cors from 'cors';
import mainRouter from './src/api/mainRoutes.js';
import { errorHandler } from "./src/middleware/errorHandler.js";


const app = express();
//allow request from our front end port
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(
  cors({
    origin: [
      "http://localhost:5173", // local Vite
      "https://healthgpt.selamkebu.com", // your real domain
      "https://www.healthgpt.selamkebu.com",
    ],
    credentials: true, // only matters if you use cookies
  }),
);
app.use(express.json());//to parse the body of a post request
app.use(express.urlencoded({extended:true}));

app.use('/api', mainRouter);

// final middleware for error handling
app.use(errorHandler);

const startServer =async ()=> {
  try {
    const connection = await db.getConnection();
    connection.release(); //If you never call connection.release(), that connection stays marked as “in use” forever.
    console.log("connected to database");

    const PORT = process.env.PORT || 4000;
    const server = app.listen(PORT, () => {
      console.log("server is running on http://localhost:4000");
    });
    
    server.on("error", (err) => {
      console.error("server error:", err);
      process.exit(1);
    });
  } catch (error) {
    console.error("error starting server:", error);
    process.exit(1); //on startup failure makes the process stop instead of sitting there half-alive, which is what you want for a failed DB connection.
  }
}

startServer();
