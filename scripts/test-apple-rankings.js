import "dotenv/config";
import sequelize from "../src/config/database.js";
import "../src/models/index.js";

import { collectAppleRankings } from "../src/services/appleRankingCollector.service.js";

const test = async () => {
  try {
    await sequelize.authenticate();

    const result = await collectAppleRankings({
      countryCode: "US",
      chartType: "grossing",
      limit: 10,
    });

    console.log("TEST RESULT:", result);
  } catch (error) {
    console.error("TEST FAILED:", error);
  } finally {
    await sequelize.close();
  }
};

test();
