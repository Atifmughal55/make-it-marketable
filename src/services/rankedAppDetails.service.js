import googlePlay from "@mradex77/google-play-scraper";
import { AppAvailability, AppMetric } from "../models/index.js";

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(
    new Date(),
  );

// App, us ki availability aur aaj ke metrics save karo
const save = async (app, country, source, details, metrics) => {
  await app.update({
    ...details,
    lastFetchedAt: new Date(),
    isAvailable: true,
  });

  const key = { appId: app.id, countryCode: country.code };
  const seen = { source, lastSeenAt: new Date(), isAvailable: true };
  const [availability, isNew] = await AppAvailability.findOrCreate({
    where: key,
    defaults: { ...key, ...seen },
  });
  if (!isNew) await availability.update(seen);

  const metricKey = { ...key, recordedAt: today() };
  const values = { ...metrics, currency: country.currencyCode || "USD" };
  const [metric, created] = await AppMetric.findOrCreate({
    where: metricKey,
    defaults: { ...metricKey, ...values },
  });
  if (!created) await metric.update(values);
};

export const saveIosDetails = async (apps, country) => {
  let detailsSaved = 0;
  if (!apps.length) return { detailsSaved };

  try {
    const params = new URLSearchParams({
      id: apps.map((app) => app.appId).join(","),
      country: country.code.toLowerCase(),
    });
    const response = await fetch(`https://itunes.apple.com/lookup?${params}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw new Error(`Apple lookup failed: ${response.status}`);

    const { results = [] } = await response.json();
    const byId = new Map(results.map((item) => [String(item.trackId), item]));

    for (const app of apps) {
      const item = byId.get(app.appId);
      if (!item) continue;
      try {
        await save(
          app,
          country,
          "apple_lookup_api",
          {
            appType: item.primaryGenreName === "Games" ? "game" : "app",
            developerId: item.artistId ? String(item.artistId) : null,
            category: item.primaryGenreName || app.category,
            description: item.description || null,
            websiteUrl: item.sellerUrl || null,
            contentRating: item.contentAdvisoryRating || null,
            releaseDate: item.releaseDate?.substring(0, 10) || null,
          },
          {
            averageRating: item.averageUserRating ?? null,
            ratingCount: item.userRatingCount ?? null,
          },
        );
        detailsSaved++;
      } catch (error) {
        console.error(`iOS details failed for ${app.appId}:`, error.message);
      }
    }
  } catch (error) {
    console.error("iOS details failed:", error.message);
  }

  return { detailsSaved };
};

export const saveAndroidDetails = async (apps, country) => {
  let detailsSaved = 0;

  for (const app of apps) {
    try {
      const item = await googlePlay.app({
        appId: app.appId,
        country: country.code.toLowerCase(),
        lang: "en",
      });
      await save(
        app,
        country,
        "google_play_scraper",
        {
          appType: item.genreId?.startsWith("GAME") ? "game" : "app",
          developerId: item.developerId ? String(item.developerId) : null,
          category: item.genre || app.category,
          description: item.description || null,
          websiteUrl: item.developerWebsite || null,
          privacyPolicyUrl: item.privacyPolicy || null,
          contentRating: item.contentRating || null,
          releaseDate: item.released
            ? new Date(item.released).toISOString().slice(0, 10)
            : null,
        },
        {
          averageRating: item.score ?? null,
          ratingCount: item.ratings ?? null,
          reviewCount: item.reviews ?? null,
          installs: item.minInstalls ?? null,
        },
      );
      detailsSaved++;
    } catch (error) {
      console.error(`Android details failed for ${app.appId}:`, error.message);
    }
    // Scraper par load na pare
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  return { detailsSaved };
};
