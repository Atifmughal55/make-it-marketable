import express from "express";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import appsRoutes from "./routes/apps.routes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/apps", appsRoutes);

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

export default app;
