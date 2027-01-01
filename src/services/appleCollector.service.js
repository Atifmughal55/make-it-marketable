import {
  App,
  AppMetric,
  AppAvailability,
  Country,
  CollectionRun,
} from "../models/index.js";

const APPLE_SEARCH_URL = "https://itunes.apple.com/search";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const retryRequest = async (requestFunction, maxAttempts = 3) => {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await requestFunction();
    } catch (error) {
      lastError = error;

      console.error(
        `Apple API attempt ${attempt}/${maxAttempts} failed:`,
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

export const collectAppleApps = async ({
  term,
  countryCode = "us",
  limit = 50,
}) => {
  if (!term || !term.trim()) {
    throw new Error("Search term is required.");
  }

  const normalizedCountry = countryCode.toUpperCase();

  const country = await Country.findByPk(normalizedCountry);

  if (!country) {
    throw new Error(`Country ${normalizedCountry} does not exist.`);
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);

  const params = new URLSearchParams({
    term: term.trim(),
    country: normalizedCountry.toLowerCase(),
    entity: "software",
    limit: String(safeLimit),
  });

  const data = await retryRequest(async () => {
    const response = await fetch(`${APPLE_SEARCH_URL}?${params}`, {
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      throw new Error(`Apple API error: ${response.status}`);
    }

    return response.json();
  });

  const results = data.results || [];

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  for (const item of results) {
    if (!item.trackId) {
      skipped++;
      continue;
    }

    try {
      // 1. Prepare app data
      const appData = {
        platform: "ios",
        appId: String(item.trackId),
        appType: item.primaryGenreName === "Games" ? "game" : "app",
        title: item.trackName || "Unknown App",
        developer: item.sellerName || item.artistName || null,
        developerId: item.artistId ? String(item.artistId) : null,
        category: item.primaryGenreName || null,
        description: item.description || null,
        iconUrl: item.artworkUrl512 || item.artworkUrl100 || null,
        storeUrl: item.trackViewUrl || null,
        websiteUrl: item.sellerUrl || null,
        contentRating: item.contentAdvisoryRating || null,
        releaseDate: item.releaseDate
          ? item.releaseDate.substring(0, 10)
          : null,
        lastFetchedAt: new Date(),
        isAvailable: true,
      };

      // 2. Find or create app
      let app = await App.findOne({
        where: {
          platform: "ios",
          appId: String(item.trackId),
        },
      });

      if (app) {
        await app.update(appData);
        updated++;
      } else {
        app = await App.create(appData);
        created++;
      }

      // 3. Save country availability
      const availability = await AppAvailability.findOne({
        where: {
          appId: app.id,
          countryCode: normalizedCountry,
        },
      });

      if (availability) {
        await availability.update({
          source: "apple_search_api",
          storeUrl: item.trackViewUrl || null,
          lastSeenAt: new Date(),
          isAvailable: true,
        });
      } else {
        await AppAvailability.create({
          appId: app.id,
          countryCode: normalizedCountry,
          source: "apple_search_api",
          storeUrl: item.trackViewUrl || null,
          firstSeenAt: new Date(),
          lastSeenAt: new Date(),
          isAvailable: true,
        });
      }

      // 4. Save daily metrics
      const metricData = {
        appId: app.id,
        countryCode: normalizedCountry,
        averageRating:
          item.averageUserRating != null ? item.averageUserRating : null,
        ratingCount:
          item.userRatingCount != null ? String(item.userRatingCount) : null,
        reviewCount: null,
        installs: null,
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
      console.error(`Apple app ${item.trackId} failed:`, error.message);
    }
  }

  return {
    country: normalizedCountry,
    searchTerm: term,
    totalFound: results.length,
    created,
    updated,
    skipped,
    failed,
  };
};

export const collectAppleAppsBatch = async ({
  keywords,
  countries,
  limit = 50,
}) => {
  const results = [];

  for (const countryCode of countries) {
    for (const term of keywords) {
      const run = await CollectionRun.create({
        source: "apple_search_api",
        countryCode: countryCode.toUpperCase(),
        searchTerm: term,
        status: "running",
        startedAt: new Date(),
      });

      try {
        const result = await collectAppleApps({
          term,
          countryCode,
          limit,
        });

        await run.update({
          status: result.failed ? "partial" : "success",
          totalFailed: result.failed,
          totalFound: result.totalFound,
          totalCreated: result.created,
          totalUpdated: result.updated,
          totalSkipped: result.skipped,
          completedAt: new Date(),
        });

        results.push({
          ...result,
          status: "success",
        });
        await delay(500);
      } catch (error) {
        console.error(
          `Apple collection error: ${term} - ${countryCode}`,
          error,
        );

        await run.update({
          status: "failed",
          errorMessage: error.message,
          completedAt: new Date(),
        });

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

    results,
  };
};
