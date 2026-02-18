import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.js";

import googleMapRoutes from "./routes/googleMap.js";

import cron from "node-cron";
 
const app = express();

 

/* ✅ Enable CORS */
app.use(
  cors({
    origin: "http://88.222.241.89:3000/",
    credentials: true,
  }),
);

app.use(express.json());

app.use("/api/auth", authRoutes);

app.use("/api/google_map", googleMapRoutes);

export default app;
