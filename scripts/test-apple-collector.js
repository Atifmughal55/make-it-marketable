import "dotenv/config";
import sequelize from "../src/config/database.js";
import "../src/models/index.js";

import { collectAppleAppsBatch } from "../src/services/appleCollector.service.js";

const testCollector = async () => {
  try {
    await sequelize.authenticate();

    const result = await collectAppleAppsBatch({
      keywords: ["productivity", "finance", "education"],
      countries: ["US", "GB"],
      limit: 10,
    });

    console.log(
      "Apple batch collection completed:",
      JSON.stringify(result, null, 2),
    );
  } catch (error) {
    console.error("Apple collection failed:", error);
  } finally {
    await sequelize.close();
  }
};

testCollector();
