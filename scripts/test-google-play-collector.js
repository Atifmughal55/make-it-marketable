import "dotenv/config";

import sequelize from "../src/config/database.js";
import "../src/models/index.js";

import { collectGooglePlayApps } from "../src/services/googlePlayCollector.service.js";

const testCollector = async () => {
  try {
    await sequelize.authenticate();

    console.log("Database connected.");

    const result = await collectGooglePlayApps({
      term: "productivity",
      countryCode: "US",
      limit: 10,
    });

    console.log(
      "Google Play collection result:",
      JSON.stringify(result, null, 2),
    );
  } catch (error) {
    console.error("Collector test failed:", error);
  } finally {
    await sequelize.close();
  }
};

testCollector();
