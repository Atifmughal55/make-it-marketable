import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import appsRoutes from "./routes/apps.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import openapi from "./docs/openapi.js";
import creditRoutes from "./routes/credits.routes.js";
import watchlistRoutes from "./routes/watchlist.routes.js";
import insightsRoutes from "./routes/insights.routes.js";

const app = express();

// Sirf in origins ko cross-origin access
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH", "DELETE", "PUT"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Client"],
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/apps", appsRoutes);

app.use("/api/v1/admin", adminRoutes);
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});
// Docs live server par nahi dikhani
if (process.env.NODE_ENV !== "production") {
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapi));
}
app.use("/api/v1/credits", creditRoutes);
app.use("/api/v1/watchlist", watchlistRoutes);
app.use("/api/v1/insights", insightsRoutes);

// Jo route mojood nahi
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

// Saari unhandled errors yahan aayengi
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);

  res.status(status).json({
    success: false,
    message:
      err.type === "entity.parse.failed"
        ? "Invalid JSON body."
        : status >= 500
          ? "Something went wrong."
          : "Bad request.",
  });
});

export default app;
