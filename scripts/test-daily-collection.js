import "dotenv/config";

import sequelize from "../src/config/database.js";
import "../src/models/index.js";

import { runDailyCollection } from "../src/services/collectionScheduler.service.js";

const testDailyCollection = async () => {
  try {
    await sequelize.authenticate();

    console.log("Database connected.");

    await runDailyCollection();
  } catch (error) {
    console.error("Daily collection test failed:", error);
  } finally {
    await sequelize.close();
  }
};

testDailyCollection();
