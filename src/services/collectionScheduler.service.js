import cron from "node-cron";
import { collectGooglePlayRankings } from "./googlePlayRankingCollector.service.js";
import { collectAppleAppsBatch } from "./appleCollector.service.js";
import { collectGooglePlayApps } from "./googlePlayCollector.service.js";
import { collectAppleRankings } from "./appleRankingCollector.service.js";
import sequelize from "../config/database.js";

// Same lock ID must be used by every instance of this application.
const COLLECTION_LOCK_ID = 20261231;
// Apple discovery keywords
const appleKeywords = [
  "productivity",
  "finance",
  "education",
  "business",
  "shopping",
  "health",
  "social networking",
  "photo video",
  "travel",
  "entertainment",
  "games",
];

// Google Play ke liye initially limited keywords.
// Free scraper par unnecessary load se bachne ke liye.
const googlePlayKeywords = [
  "productivity",
  "finance",
  "education",
  "business",
  "games",
];

// Initial country coverage
const countries = ["US", "GB", "PK", "CA", "AU"];

let isCollectionRunning = false;

const collectGooglePlayBatch = async () => {
  const results = [];

  for (const countryCode of countries) {
    for (const term of googlePlayKeywords) {
      try {
        const result = await collectGooglePlayApps({
          term,
          countryCode,
          limit: 10,
        });

        results.push({
          ...result,
          status: result.status || "success",
        });
      } catch (error) {
        console.error(
          `Google Play failed: ${term} - ${countryCode}:`,
          error.message,
        );

        results.push({
          country: countryCode,
          searchTerm: term,
          status: "failed",
          error: error.message,
        });
      }
    }
  }

  return {
    totalSearches: results.length,
    successfulSearches: results.filter((item) => item.status === "success")
      .length,
    failedSearches: results.filter((item) => item.status === "failed").length,
    totalFound: results.reduce((sum, item) => sum + (item.totalFound || 0), 0),
    totalCreated: results.reduce((sum, item) => sum + (item.created || 0), 0),
    totalUpdated: results.reduce((sum, item) => sum + (item.updated || 0), 0),
    totalFailedApps: results.reduce((sum, item) => sum + (item.failed || 0), 0),
    results,
  };
};

const collectGooglePlayRankingBatch = async () => {
  const chartTypes = ["free", "paid", "grossing"];
  const results = [];

  for (const countryCode of countries) {
    for (const chartType of chartTypes) {
      try {
        const result = await collectGooglePlayRankings({
          countryCode,
          chartType,
          limit: 10,
        });

        results.push(result);
      } catch (error) {
        console.error(
          `Ranking failed: ${chartType} - ${countryCode}:`,
          error.message,
        );
      }
    }
  }

  console.log(
    `Google Play rankings completed: ${results.length}/15 successful.`,
  );

  return results;
};

const collectAppleRankingBatch = async () => {
  const chartTypes = ["free", "paid", "grossing"];
  const results = [];

  for (const countryCode of countries) {
    for (const chartType of chartTypes) {
      try {
        const result = await collectAppleRankings({
          countryCode,
          chartType,
          limit: 10,
        });

        results.push(result);
      } catch (error) {
        console.error(
          `Apple ranking failed: ${chartType} - ${countryCode}:`,
          error.message,
        );
      }
    }
  }

  console.log(`Apple rankings completed: ${results.length}/15 successful.`);

  return results;
};

export const runDailyCollection = async () => {
  if (isCollectionRunning) {
    console.log("Daily collection already running. Skipping.");
    return;
  }

  isCollectionRunning = true;

  let lockConnection = null;
  let lockAcquired = false;

  try {
    lockConnection = await sequelize.connectionManager.getConnection({
      type: "WRITE",
      useMaster: true,
    });

    const lockResult = await lockConnection.query(
      "SELECT pg_try_advisory_lock($1) AS locked",
      [COLLECTION_LOCK_ID],
    );

    lockAcquired = lockResult.rows[0]?.locked === true;

    if (!lockAcquired) {
      console.log(
        "Another server is already running daily collection. Skipping.",
      );
      return;
    }

    console.log("==================================");
    console.log("Daily app collection started.");
    console.log("Database lock acquired.");
    console.log("==================================");

    // Apple App Store collection
    try {
      console.log("Starting Apple App Store collection...");

      const appleResult = await collectAppleAppsBatch({
        keywords: appleKeywords,
        countries,
        limit: 50,
      });

      console.log(
        "Apple collection completed:",
        JSON.stringify(appleResult, null, 2),
      );
    } catch (error) {
      console.error("Apple collection failed:", error.message);
    }

    // Google Play app discovery
    try {
      console.log("Starting Google Play collection...");

      const googleResult = await collectGooglePlayBatch();

      console.log(
        "Google Play collection completed:",
        JSON.stringify(googleResult, null, 2),
      );
    } catch (error) {
      console.error("Google Play batch failed:", error.message);
    }

    // Apple App Store rankings
    try {
      console.log("Starting Apple App Store rankings collection...");

      const appleRankingResults = await collectAppleRankingBatch();

      console.log(
        "Apple rankings completed:",
        JSON.stringify(appleRankingResults, null, 2),
      );
    } catch (error) {
      console.error("Apple rankings failed:", error.message);
    }

    // Google Play rankings
    try {
      console.log("Starting Google Play rankings collection...");

      const rankingResults = await collectGooglePlayRankingBatch();

      console.log(
        "Google Play rankings completed:",
        JSON.stringify(rankingResults, null, 2),
      );
    } catch (error) {
      console.error("Google Play rankings failed:", error.message);
    }

    console.log("==================================");
    console.log("Daily collection finished.");
    console.log("==================================");
  } catch (error) {
    console.error("Daily collection scheduler error:", error);
  } finally {
    if (lockConnection) {
      try {
        if (lockAcquired) {
          await lockConnection.query("SELECT pg_advisory_unlock($1)", [
            COLLECTION_LOCK_ID,
          ]);

          console.log("Database collection lock released.");
        }
      } catch (error) {
        console.error("Could not release database lock:", error);
      } finally {
        await sequelize.connectionManager.releaseConnection(lockConnection);
      }
    }

    isCollectionRunning = false;
  }
};

export const startCollectionScheduler = () => {
  cron.schedule("0 2 * * *", runDailyCollection, {
    timezone: "Asia/Karachi",
  });

  console.log(
    "Daily Apple + Google Play scheduler started. Runs at 2:00 AM Pakistan time.",
  );
};
