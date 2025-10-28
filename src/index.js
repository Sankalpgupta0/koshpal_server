import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import connectDB from "./db/index.js";
import { startReminderJob } from "./utils/reminderJob.js";


dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(
  cors({
    origin: true, // Allow all origins for development
    credentials: true, // Allow cookies to be sent
  }),
);
app.use(express.json());
app.use(cookieParser());


// ====== 1️⃣ Load credentials ======
import { google } from "googleapis";
import fs from "fs";
import path from "path";

// Load credentials from environment variables or file
let client_id, client_secret, redirect_uri;

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  // Use environment variables (production)
  client_id = process.env.GOOGLE_CLIENT_ID;
  client_secret = process.env.GOOGLE_CLIENT_SECRET;
  redirect_uri = process.env.GOOGLE_REDIRECT_URI || "http://localhost:5000/oauth2callback";
} else {
  // Use credentials.json file (local development)
  const credentialsPath = path.resolve("credentials.json");
  const credentials = JSON.parse(fs.readFileSync(credentialsPath, "utf-8"));
  ({ client_secret, client_id } = credentials.web);
  redirect_uri = credentials.web.redirect_uris[0];
}

const oAuth2Client = new google.auth.OAuth2(
  client_id,
  client_secret,
  redirect_uri
);

// ====== 2️⃣ Route: Start Auth ======
app.get("/auth", (req, res) => {
  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/calendar"],
  });
  res.redirect(authUrl);
});
app.get("/oauth2callback", async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).send("Missing code param");

  try {
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    // Save tokens for reuse (optional)
    fs.writeFileSync("tokens.json", JSON.stringify(tokens));

    res.send("Authorization successful! You can now create a Meet link.");
  } catch (err) {
    console.error("Error retrieving tokens:", err);
    res.status(500).send("Error retrieving tokens");
  }
});
// =======================================================

// routes
import employeeRouter from "./routes/employee.route.js";
import hrRouter from "./routes/hr.route.js";
import cfoRouter from "./routes/cfo.route.js";
import adminRouter from "./routes/admin.route.js";
import sessionsRouter from "./routes/sessions.route.js";
import companyRouter from "./routes/company.route.js";
import meetRouter from "./routes/meet.route.js";
import transactionRouter from "./routes/transaction.route.js";
import analyticsRouter from "./routes/analytics.route.js";
import financialGoalsRouter from "./routes/financialGoals.route.js";

app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.use("/api/employee", employeeRouter);
app.use("/api/hr", hrRouter);
app.use("/api/cfo", cfoRouter);
app.use("/api/admin", adminRouter);
app.use("/api/sessions", sessionsRouter);
app.use("/api/company", companyRouter);
app.use("/api/meet", meetRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/financial-goals", financialGoalsRouter);

// Global error handling middleware
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("❌ Unhandled Error:", err);
  req.logStep?.("Global Error Handler", {
    error: err.message,
    stack: err.stack,
  });
  res.status(500).json({
    message: "Internal server error",
    error: err.message,
    ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
  });
});

// Start the server
connectDB()
  .then(() => {
    // Start reminder job only after DB is connected
    startReminderJob();

    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Failed to connect to the database:", err);
  });
