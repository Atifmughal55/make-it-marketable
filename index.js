import "dotenv/config";
import http from "http";
import app from "./src/app.js";
import sequelize from "./src/config/database.js";
import "./src/models/index.js";
import { startCollectionScheduler } from "./src/services/collectionScheduler.service.js";
const PORT = Number(process.env.PORT || 8000);

const startServer = async () => {
  try {
    // Pehle database connection check karo
    await sequelize.authenticate();
    console.log("Database connected successfully.");

    // Jo tables mojood nahi, unhein models se banao
    await sequelize.sync();
    console.log("Database tables synchronized successfully.");

    const httpServer = http.createServer(app);
    httpServer.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);

      startCollectionScheduler();
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
