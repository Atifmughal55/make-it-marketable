import cron from "node-cron";

import { collectAppleAppsBatch } from "./appleCollector.service.js";
import { collectGooglePlayApps } from "./googlePlayCollector.service.js";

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

export const runDailyCollection = async () => {
  if (isCollectionRunning) {
    console.log("Daily collection already running. Skipping.");
    return;
  }

  isCollectionRunning = true;

  console.log("==================================");
  console.log("Daily app collection started.");
  console.log("==================================");

  try {
    // 1. Apple App Store collection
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

    // 2. Google Play collection
    // Apple fail hone ke bawajood yeh execute hoga.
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

    console.log("==================================");
    console.log("Daily app collection finished.");
    console.log("==================================");
  } finally {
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
