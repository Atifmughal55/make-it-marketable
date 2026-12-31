import cron from "node-cron";
import { collectAppleAppsBatch } from "./appleCollector.service.js";

const keywords = [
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

const countries = ["US", "GB", "PK", "CA", "AU"];

let isCollectionRunning = false;

export const runDailyAppleCollection = async () => {
  if (isCollectionRunning) {
    console.log("Apple collection already running. Skipping.");
    return;
  }

  isCollectionRunning = true;

  console.log("Daily Apple collection started.");

  try {
    const result = await collectAppleAppsBatch({
      keywords,
      countries,
      limit: 50,
    });

    console.log(
      "Daily Apple collection completed:",
      JSON.stringify(result, null, 2),
    );
  } catch (error) {
    console.error("Daily Apple collection failed:", error);
  } finally {
    isCollectionRunning = false;
  }
};

export const startCollectionScheduler = () => {
  cron.schedule("0 2 * * *", runDailyAppleCollection, {
    timezone: "Asia/Karachi",
  });

  console.log(
    "Apple collection scheduler started. Daily at 2:00 AM Pakistan time.",
  );
};
