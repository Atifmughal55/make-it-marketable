import "dotenv/config";

import sequelize from "../src/config/database.js";
import "../src/models/index.js";

import { collectGooglePlayRankings } from "../src/services/googlePlayRankingCollector.service.js";

const test = async () => {
  try {
    await sequelize.authenticate();

    const result = await collectGooglePlayRankings({
      countryCode: "US",
      chartType: "grossing",
      limit: 10,
    });

    console.log("\nTest result:");
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("Ranking test failed:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

test();
