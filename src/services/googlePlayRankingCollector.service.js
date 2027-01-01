import { list, collection, category } from "@mradex77/google-play-scraper";

import { App, AppRanking, Country } from "../models/index.js";
import { saveAndroidDetails } from "./rankedAppDetails.service.js";
const getPakistanDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

export const collectGooglePlayRankings = async ({
  countryCode = "US",
  chartType = "free",
  limit = 100,
}) => {
  const normalizedCountry = countryCode.toUpperCase();

  const country = await Country.findByPk(normalizedCountry);

  if (!country) {
    throw new Error(`Country ${normalizedCountry} does not exist.`);
  }

  const chartCollections = {
    free: collection.TOP_FREE,
    paid: collection.TOP_PAID,
    grossing: collection.GROSSING,
  };

  const selectedCollection = chartCollections[chartType];

  if (!selectedCollection) {
    throw new Error(`Unsupported chart type: ${chartType}`);
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);

  console.log(`Collecting Google Play Top ${chartType} - ${normalizedCountry}`);

  const apps = await list({
    collection: selectedCollection,
    category: category.APPLICATION,
    num: safeLimit,
    country: normalizedCountry.toLowerCase(),
    lang: "en",
  });

  const recordedAt = getPakistanDate();

  let createdApps = 0;
  let existingApps = 0;
  let createdRankings = 0;
  let updatedRankings = 0;
  let failed = 0;
  const rankedApps = [];
  for (let index = 0; index < apps.length; index++) {
    const item = apps[index];

    try {
      if (!item.appId || !item.title) {
        failed++;
        continue;
      }

      // Existing app ko overwrite nahi karna.
      const [app, wasCreated] = await App.findOrCreate({
        where: {
          platform: "android",
          appId: String(item.appId),
        },
        defaults: {
          platform: "android",
          appId: String(item.appId),
          appType: "app",
          title: item.title,
          developer: item.developer || null,
          category: "all",
          iconUrl: item.icon || null,
          storeUrl: item.url || null,
          isAvailable: true,
        },
      });

      if (wasCreated) {
        createdApps++;
      } else {
        existingApps++;
      }

      const rank = index + 1;

      rankedApps.push(app);
      const rankingData = {
        appId: app.id,
        countryCode: normalizedCountry,
        chartType,
        category: "all",
        rank,
        recordedAt,
      };

      const existingRanking = await AppRanking.findOne({
        where: {
          appId: app.id,
          countryCode: normalizedCountry,
          chartType,
          category: "all",
          recordedAt,
        },
      });

      if (existingRanking) {
        await existingRanking.update(rankingData);
        updatedRankings++;
      } else {
        await AppRanking.create(rankingData);
        createdRankings++;
      }
    } catch (error) {
      failed++;
      console.error(
        `Ranking collection failed for ${item.appId}:`,
        error.message,
      );
    }
  }

  const details = await saveAndroidDetails(rankedApps, country);

  const result = {
    ...details,
    platform: "android",
    country: normalizedCountry,
    chartType,
    totalFound: apps.length,
    createdApps,
    existingApps,
    createdRankings,
    updatedRankings,
    failed,
    recordedAt,
  };

  console.log("Google Play ranking collection completed:", result);

  return result;
};
