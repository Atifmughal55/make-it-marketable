import googlePlay from "@mradex77/google-play-scraper";

import { App, AppMetric, AppAvailability, Country } from "../models/index.js";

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

  const searchResults = await googlePlay.search({
    term: term.trim(),
    num: safeLimit,
    lang: "en",
    country: normalizedCountry.toLowerCase(),
  });

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  const today = new Date().toISOString().slice(0, 10);

  for (const searchItem of searchResults) {
    try {
      if (!searchItem.appId) {
        skipped++;
        continue;
      }

      // Search result ki bajaye complete app details fetch karein.
      const item = await googlePlay.app({
        appId: searchItem.appId,
        country: normalizedCountry.toLowerCase(),
        lang: "en",
      });

      const appData = {
        platform: "android",
        appId: String(item.appId),
        appType: "app",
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

  return {
    country: normalizedCountry,
    searchTerm: term,
    totalFound: searchResults.length,
    created,
    updated,
    skipped,
    failed,
  };
};
