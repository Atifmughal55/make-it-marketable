import express from "express";
import authRoutes from "./routes/auth.routes.js";
const app = express();
app.use(express.json());

app.use("/api/v1/auth", authRoutes);
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

export default app;
