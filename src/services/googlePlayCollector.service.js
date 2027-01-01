import googlePlay from "@mradex77/google-play-scraper";

import {
  App,
  AppMetric,
  AppAvailability,
  Country,
  CollectionRun,
} from "../models/index.js";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const retryRequest = async (requestFunction, maxAttempts = 3) => {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await requestFunction();
    } catch (error) {
      lastError = error;

      console.error(
        `Request attempt ${attempt}/${maxAttempts} failed:`,
        error.message,
      );

      if (attempt < maxAttempts) {
        const waitTime = 1500 * 2 ** (attempt - 1);

        console.log(`Retrying after ${waitTime}ms...`);

        await delay(waitTime);
      }
    }
  }

  throw lastError;
};

export const collectGooglePlayApps = async ({
  term,
  countryCode = "US",
  limit = 10,
}) => {
  if (!term || !term.trim()) {
    throw new Error("Search term is required.");
  }

  const normalizedCountry = countryCode.toUpperCase();

  const country = await Country.findByPk(normalizedCountry);

  if (!country) {
    throw new Error(`Country ${normalizedCountry} does not exist.`);
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);

  // Create collection history
  const collectionRun = await CollectionRun.create({
    source: "google_play",
    countryCode: normalizedCountry,
    searchTerm: term.trim(),
    status: "running",
    startedAt: new Date(),
  });

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;
  let totalFound = 0;

  try {
    const searchResults = await retryRequest(() =>
      googlePlay.search({
        term: term.trim(),
        num: safeLimit,
        lang: "en",
        country: normalizedCountry.toLowerCase(),
      }),
    );

    totalFound = searchResults.length;

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    for (const searchItem of searchResults) {
      try {
        if (!searchItem.appId) {
          skipped++;
          continue;
        }

        const item = await retryRequest(() =>
          googlePlay.app({
            appId: searchItem.appId,
            country: normalizedCountry.toLowerCase(),
            lang: "en",
          }),
        );

        // Next detail request se pehle 1 second wait
        await delay(1000);
        const appData = {
          platform: "android",
          appId: String(item.appId),
          appType: item.genreId?.startsWith("GAME") ? "game" : "app",
          title: item.title || searchItem.title || "Unknown App",
          developer: item.developer || null,
          developerId: item.developerId ? String(item.developerId) : null,
          category: item.genre || null,
          description: item.description || null,
          iconUrl: item.icon || null,
          storeUrl: item.url || searchItem.url || null,
          websiteUrl: item.developerWebsite || null,
          privacyPolicyUrl: item.privacyPolicy || null,
          contentRating: item.contentRating || null,
          releaseDate: item.released
            ? new Date(item.released).toISOString().slice(0, 10)
            : null,
          lastFetchedAt: new Date(),
          isAvailable: true,
        };

        let app = await App.findOne({
          where: {
            platform: "android",
            appId: String(item.appId),
          },
        });

        if (app) {
          await app.update(appData);
          updated++;
        } else {
          app = await App.create(appData);
          created++;
        }

        // Country-wise availability
        const availability = await AppAvailability.findOne({
          where: {
            appId: app.id,
            countryCode: normalizedCountry,
          },
        });

        if (availability) {
          await availability.update({
            source: "google_play_scraper",
            storeUrl: item.url || null,
            lastSeenAt: new Date(),
            isAvailable: true,
          });
        } else {
          await AppAvailability.create({
            appId: app.id,
            countryCode: normalizedCountry,
            source: "google_play_scraper",
            storeUrl: item.url || null,
            firstSeenAt: new Date(),
            lastSeenAt: new Date(),
            isAvailable: true,
          });
        }

        // Daily country-wise metrics
        const metricData = {
          appId: app.id,
          countryCode: normalizedCountry,
          averageRating: item.score ?? null,
          ratingCount: item.ratings != null ? String(item.ratings) : null,
          reviewCount: item.reviews != null ? String(item.reviews) : null,
          installs: item.minInstalls != null ? String(item.minInstalls) : null,
          downloadsEstimate: null,
          estimatedRevenue: null,
          currency: country.currencyCode || "USD",
          recordedAt: today,
        };

        const existingMetric = await AppMetric.findOne({
          where: {
            appId: app.id,
            countryCode: normalizedCountry,
            recordedAt: today,
          },
        });

        if (existingMetric) {
          await existingMetric.update(metricData);
        } else {
          await AppMetric.create(metricData);
        }
      } catch (error) {
        failed++;
        console.error(`Failed to collect ${searchItem.appId}:`, error.message);
      }
    }

    const status =
      failed === 0 ? "success" : created + updated > 0 ? "partial" : "failed";

    await collectionRun.update({
      status,
      totalFound,
      totalCreated: created,
      totalUpdated: updated,
      totalSkipped: skipped,
      totalFailed: failed,
      completedAt: new Date(),
    });

    return {
      country: normalizedCountry,
      searchTerm: term,
      totalFound,
      created,
      updated,
      skipped,
      failed,
      status,
    };
  } catch (error) {
    await collectionRun.update({
      status: "failed",
      totalFound,
      totalCreated: created,
      totalUpdated: updated,
      totalSkipped: skipped,
      totalFailed: failed,
      completedAt: new Date(),
      errorMessage: error.message,
    });

    throw error;
  }
};
