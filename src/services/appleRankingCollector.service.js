import { App, AppRanking, Country } from "../models/index.js";
import { saveIosDetails } from "./rankedAppDetails.service.js";
const getPakistanDate = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
};

const chartEndpoints = {
  free: "topfreeapplications",
  paid: "toppaidapplications",
  grossing: "topgrossingapplications",
};

export const collectAppleRankings = async ({
  countryCode = "US",
  chartType = "free",
  limit = 100,
}) => {
  const normalizedCountry = countryCode.toUpperCase();

  const country = await Country.findByPk(normalizedCountry);

  if (!country) {
    throw new Error(`Country ${normalizedCountry} does not exist.`);
  }

  const endpoint = chartEndpoints[chartType];

  if (!endpoint) {
    throw new Error(`Unsupported chart type: ${chartType}`);
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);

  const url =
    `https://itunes.apple.com/${normalizedCountry.toLowerCase()}` +
    `/rss/${endpoint}/limit=${safeLimit}/json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Apple RSS request failed: ${response.status}`);
  }

  const data = await response.json();
  const entries = data.feed?.entry || [];

  const recordedAt = getPakistanDate();

  let createdApps = 0;
  let existingApps = 0;
  let createdRankings = 0;
  let updatedRankings = 0;
  let failed = 0;
  const rankedApps = [];
  for (let index = 0; index < entries.length; index++) {
    const item = entries[index];

    try {
      const appId = item.id?.attributes?.["im:id"];
      const title = item["im:name"]?.label;

      if (!appId || !title) {
        failed++;
        continue;
      }

      const [app, wasCreated] = await App.findOrCreate({
        where: {
          platform: "ios",
          appId: String(appId),
        },
        defaults: {
          platform: "ios",
          appId: String(appId),
          appType: "app",
          title,
          developer: item["im:artist"]?.label || null,
          category: "all",
          iconUrl: item["im:image"]?.at(-1)?.label || null,
          storeUrl: item.link?.attributes?.href || null,
          isAvailable: true,
        },
      });

      if (wasCreated) createdApps++;
      else existingApps++;

      rankedApps.push(app);
      const rankingData = {
        appId: app.id,
        countryCode: normalizedCountry,
        chartType,
        category: "all",
        rank: index + 1,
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
        `Apple ranking failed for entry ${index + 1}:`,
        error.message,
      );
    }
  }

  const details = await saveIosDetails(rankedApps, country);

  const result = {
    ...details,
    platform: "ios",
    country: normalizedCountry,
    chartType,
    totalFound: entries.length,
    createdApps,
    existingApps,
    createdRankings,
    updatedRankings,
    failed,
    recordedAt,
  };

  console.log("Apple ranking collection completed:", result);

  return result;
};
