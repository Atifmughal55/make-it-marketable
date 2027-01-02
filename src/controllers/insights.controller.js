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
