require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const cors = require("cors");
const cookieParser = require("cookie-parser");

// Fail fast with a clear message if required settings are missing.
// Locally these come from backend/.env; on a host (Render etc.) set them
// in the service's environment settings, since .env is not committed.
const missingEnv = ["MONGO_URI", "JWT_SECRET"].filter((k) => !process.env[k]);
if (missingEnv.length) {
  console.error(
    `Missing required environment variables: ${missingEnv.join(", ")}. ` +
      "Set them in backend/.env locally, or in your hosting provider's environment settings."
  );
  process.exit(1);
}
if (!process.env.GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not set: AI features will return an error.");
}

// Strip MongoDB operators (e.g. { "$gt": "" }) from user-supplied query filters
mongoose.set("sanitizeFilter", true);

const app = express();
connectDB();

// Comma-separated list of allowed frontend origins
const allowedOrigins = (
  process.env.CLIENT_URL ||
  "http://localhost:3000,https://insight-intern.netlify.app,https://marvelous-nougat-fb7e17.netlify.app"
)
  .split(",")
  .map((o) => o.trim());

const corsOptions = {
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true, // Allow cookies/credentials to be sent
};

// Needed so secure cookies work behind a hosting proxy (Render, Railway, etc.)
app.set("trust proxy", 1);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors(corsOptions));

const userRoutes = require("./routes/userRoutes");
const skillRoutes = require("./routes/skillRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const profileRoutes = require("./routes/profileRoutes");
const readinessRoutes = require("./routes/readinessRoutes");
const roadmapRoutes = require("./routes/roadmapRoutes");

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/users", userRoutes);
app.use("/api/skills", skillRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/readiness", readinessRoutes);
app.use("/api/roadmaps", roadmapRoutes);

// 404 Error handling for undefined routes
app.use((req, res, next) => {
  res.status(404).json({
    message: "Route not found",
    error: "NotFoundError",
    status: 404,
  });
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);

  const statusCode = err.status || 500;
  const message = err.message || "Something went wrong";

  res.status(statusCode).json({
    message,
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
