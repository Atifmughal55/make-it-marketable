import { QueryTypes } from "sequelize";
import sequelize from "../config/database.js";

export const readFilters = (query) => ({
  country: String(query.country || "US").toUpperCase(),
  platform: String(query.platform || ""),
  category: String(query.category || "")
    .trim()
    .toLowerCase(),
  maxRating: Number(query.maxRating || 4),
  minRatings: Number(query.minRatings || 1000),
});

export const getOpportunities = async (req, res) => {
  const f = readFilters(req.query);

  if (
    !/^[A-Z]{2}$/.test(f.country) ||
    !["", "ios", "android"].includes(f.platform) ||
    !(f.maxRating >= 1 && f.maxRating <= 4.5) ||
    !(Number.isInteger(f.minRatings) && f.minRatings >= 100)
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid filters." });
  }

  // Har app ka sab se naya metric (pichle 14 din ka)
  const opportunities = await sequelize.query(
    `WITH latest AS (
       SELECT DISTINCT ON (m."appId")
              m."appId", m."averageRating", m."ratingCount", m."installs", m."recordedAt"
       FROM app_metrics m
       WHERE m."countryCode" = :country AND m."recordedAt" >= CURRENT_DATE - 14
       ORDER BY m."appId", m."recordedAt" DESC
     )
     SELECT a.id, a."appId", a.platform, a.title, a.developer, a.category, a."iconUrl",
            l."averageRating", l."ratingCount", l.installs, l."recordedAt",
            ROUND((LN(l."ratingCount"::numeric) * (5 - l."averageRating")), 1) AS score
     FROM latest l
     JOIN apps a ON a.id = l."appId"
     WHERE l."ratingCount" >= :minRatings
       AND l."averageRating" > 0
       AND l."averageRating" <= :maxRating
       AND (:platform = '' OR a.platform::text = :platform)
       AND (:category = '' OR LOWER(a.category) = :category)
     ORDER BY score DESC
     LIMIT 25`,
    { replacements: f, type: QueryTypes.SELECT },
  );

  res.json({ success: true, filters: f, opportunities });
};

export const readRising = (query) => ({
  country: String(query.country || "US").toUpperCase(),
  platform: String(query.platform || "ios"),
  chartType: String(query.chartType || "free"),
});

export const getRising = async (req, res) => {
  const f = readRising(req.query);

  if (
    !/^[A-Z]{2}$/.test(f.country) ||
    !["ios", "android"].includes(f.platform) ||
    !["free", "paid", "grossing"].includes(f.chartType)
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid filters." });
  }

  const rows = await sequelize.query(
    `WITH chart AS (
       SELECT r."appId", r."recordedAt", MIN(r.rank) AS rank
       FROM app_rankings r
       JOIN apps a ON a.id = r."appId"
       WHERE r."countryCode" = :country AND r."chartType"::text = :chartType
         AND a.platform::text = :platform
       GROUP BY r."appId", r."recordedAt"
     ),
     newest AS (SELECT MAX("recordedAt") AS day FROM chart),
     oldest AS (
       SELECT MIN(c."recordedAt") AS day FROM chart c, newest n
       WHERE c."recordedAt" >= n.day - 7 AND c."recordedAt" < n.day
     )
     SELECT a.id, a."appId", a.platform, a.title, a.developer, a."iconUrl",
            now.rank, before.rank AS "previousRank",
            before.rank - now.rank AS change,
            n.day AS "currentDate", o.day AS "previousDate"
     FROM newest n
     CROSS JOIN oldest o
     JOIN chart now ON now."recordedAt" = n.day
     LEFT JOIN chart before ON before."recordedAt" = o.day AND before."appId" = now."appId"
     JOIN apps a ON a.id = now."appId"
     WHERE o.day IS NOT NULL AND (before.rank IS NULL OR before.rank > now.rank)
     ORDER BY change DESC NULLS LAST, now.rank ASC
     LIMIT 50`,
    { replacements: f, type: QueryTypes.SELECT },
  );

  res.json({
    success: true,
    filters: f,
    rising: rows.filter((r) => r.previousRank !== null),
    newEntries: rows.filter((r) => r.previousRank === null),
  });
};
