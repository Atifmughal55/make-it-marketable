import "dotenv/config";

import sequelize from "../src/config/database.js";
import "../src/models/index.js";

import { collectAppleApps } from "../src/services/appleCollector.service.js";

const test = async () => {
  try {
    await sequelize.authenticate();

    const result = await collectAppleApps({
      term: "productivity",
      countryCode: "US",
      limit: 10,
    });

    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("Full error:", error);
  } finally {
    await sequelize.close();
  }
};

test();
