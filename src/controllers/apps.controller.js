import { Op, literal } from "sequelize";
import { App, AppRanking } from "../models/index.js";

const isUUID = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
const allowedSortFields = [
  "createdAt",
  "title",
  "releaseDate",
  "lastFetchedAt",
  "rating",
  "ratingCount",
];
export const getApps = async (req, res) => {
  try {
    // Har query parameter sirf ek dafa aana chahiye
    const repeated = Object.keys(req.query).find(
      (key) => typeof req.query[key] !== "string",
    );

    if (repeated) {
      return res.status(400).json({
        success: false,
        message: `Query parameter "${repeated}" must be provided only once.`,
      });
    }
    const {
      search,
      platform,
      country,
      category,
      appType,
      developer,
      minRating,
      releaseFrom,
      releaseTo,
      sortBy = "createdAt",
      order = "DESC",
      minInstalls,
      maxInstalls,
    } = req.query;
    // Pagination
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 25, 1),
      100,
    );

    const offset = (page - 1) * limit;

    // Validate filters
    if (platform && !["ios", "android"].includes(platform)) {
      return res.status(400).json({
        success: false,
        message: "Invalid platform. Use ios or android.",
      });
    }

    if (appType && !["app", "game"].includes(appType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appType. Use app or game.",
      });
    }

    if (country && !/^[A-Za-z]{2}$/.test(country)) {
      return res.status(400).json({
        success: false,
        message: "Country must be a valid two-letter code.",
      });
    }

    let parsedMinRating = null;

    if (minRating !== undefined) {
      parsedMinRating = Number(minRating);

      if (
        !Number.isFinite(parsedMinRating) ||
        parsedMinRating < 0 ||
        parsedMinRating > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "minRating must be a number between 0 and 5.",
        });
      }
    }

    const parsedMinInstalls =
      minInstalls !== undefined ? Number(minInstalls) : null;

    const parsedMaxInstalls =
      maxInstalls !== undefined ? Number(maxInstalls) : null;

    if (
      parsedMinInstalls !== null &&
      (!Number.isSafeInteger(parsedMinInstalls) || parsedMinInstalls < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "minInstalls must be a valid non-negative integer.",
      });
    }

    if (
      parsedMaxInstalls !== null &&
      (!Number.isSafeInteger(parsedMaxInstalls) || parsedMaxInstalls < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "maxInstalls must be a valid non-negative integer.",
      });
    }

    if (
      parsedMinInstalls !== null &&
      parsedMaxInstalls !== null &&
      parsedMinInstalls > parsedMaxInstalls
    ) {
      return res.status(400).json({
        success: false,
        message: "minInstalls cannot be greater than maxInstalls.",
      });
    }
    const isValidDate = (value) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
      }

      const date = new Date(`${value}T00:00:00.000Z`);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    };

    if (releaseFrom && !isValidDate(releaseFrom)) {
      return res.status(400).json({
        success: false,
        message: "releaseFrom must be a valid date in YYYY-MM-DD format.",
      });
    }

    if (releaseTo && !isValidDate(releaseTo)) {
      return res.status(400).json({
        success: false,
        message: "releaseTo must be a valid date in YYYY-MM-DD format.",
      });
    }

    if (releaseFrom && releaseTo && releaseFrom > releaseTo) {
      return res.status(400).json({
        success: false,
        message: "releaseFrom cannot be later than releaseTo.",
      });
    }

    if (!allowedSortFields.includes(sortBy)) {
      return res.status(400).json({
        success: false,
        message: `Invalid sortBy. Allowed: ${allowedSortFields.join(", ")}`,
      });
    }

    const sortOrder = order.toUpperCase();

    if (!["ASC", "DESC"].includes(sortOrder)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order. Use ASC or DESC.",
      });
    }

    const metricCountryCondition = country
      ? `AND "countryCode" = '${country.toUpperCase()}'`
      : "";
    const latestRating = literal(`(
  SELECT "averageRating"
  FROM "app_metrics"
  WHERE "appId" = "App"."id"
  ${metricCountryCondition}
  ORDER BY "recordedAt" DESC
  LIMIT 1
)`);

    const latestRatingCount = literal(`(
  SELECT "ratingCount"
  FROM "app_metrics"
  WHERE "appId" = "App"."id"
  ${metricCountryCondition}
  ORDER BY "recordedAt" DESC
  LIMIT 1
)`);

    const latestInstalls = literal(`(
  SELECT "installs"
  FROM "app_metrics"
  WHERE "appId" = "App"."id"
  ${metricCountryCondition}
  AND "installs" IS NOT NULL
  ORDER BY "recordedAt" DESC
  LIMIT 1
)`);
    // Build database filters
    const where = {};

    if (parsedMinInstalls !== null || parsedMaxInstalls !== null) {
      const installsConditions = [];

      if (parsedMinInstalls !== null) {
        installsConditions.push(
          literal(`${latestInstalls.val} >= ${parsedMinInstalls}`),
        );
      }

      if (parsedMaxInstalls !== null) {
        installsConditions.push(
          literal(`${latestInstalls.val} <= ${parsedMaxInstalls}`),
        );
      }

      where[Op.and] = [...(where[Op.and] || []), ...installsConditions];
    }
    if (releaseFrom || releaseTo) {
      where.releaseDate = {};

      if (releaseFrom) {
        where.releaseDate[Op.gte] = releaseFrom;
      }

      if (releaseTo) {
        where.releaseDate[Op.lte] = releaseTo;
      }
    }
    if (parsedMinRating !== null) {
      where[Op.and] = [
        ...(where[Op.and] || []),
        literal(`${latestRating.val} >= ${parsedMinRating}`),
      ];
    }
    if (platform) {
      where.platform = platform;
    }

    if (appType) {
      where.appType = appType;
    }

    if (category) {
      where.category = {
        [Op.iLike]: `%${category}%`,
      };
    }

    if (developer) {
      where.developer = {
        [Op.iLike]: `%${developer.trim()}%`,
      };
    }
    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { developer: { [Op.iLike]: `%${search}%` } },
      ];
    }

    // Country availability filter
    const include = [];

    if (country) {
      include.push({
        association: "availabilities",
        attributes: [],
        where: {
          countryCode: country.toUpperCase(),
          isAvailable: true,
        },
        required: true,
      });
    }

    const { count, rows } = await App.findAndCountAll({
      where,
      include,
      attributes: [
        "id",
        "platform",
        "appId",
        "appType",
        "title",
        "developer",
        "category",
        "iconUrl",
        "storeUrl",
        "releaseDate",
        "lastFetchedAt",
        "createdAt",
        [latestRating, "latestAverageRating"],
        [latestRatingCount, "latestRatingCount"],
        [latestInstalls, "latestInstalls"],
      ],
      distinct: true,
      // Khali values hamesha aakhir mein
      order: [
        literal(
          `${
            sortBy === "rating"
              ? latestRating.val
              : sortBy === "ratingCount"
                ? latestRatingCount.val
                : `"App"."${sortBy}"`
          } ${sortOrder} NULLS LAST`,
        ),
      ],
      limit,
      offset,
    });

    res.status(200).json({
      success: true,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        limit,
        hasNextPage: page < Math.ceil(count / limit),
        hasPreviousPage: page > 1,
      },
      filters: {
        search: search || null,
        platform: platform || null,
        country: country?.toUpperCase() || null,
        category: category || null,
        appType: appType || null,
        sortBy,
        order: sortOrder,
        minRating: parsedMinRating,
        developer: developer || null,
        releaseFrom: releaseFrom || null,
        releaseTo: releaseTo || null,
        minInstalls: parsedMinInstalls,
        maxInstalls: parsedMaxInstalls,
      },
      apps: rows,
    });
  } catch (error) {
    console.error("Get apps error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch apps.",
    });
  }
};

// Har group ki sirf sab se nayi row (rows pehle se newest first hain)
const latestBy = (rows, keyOf) => {
  const seen = new Map();
  for (const row of rows) {
    if (!seen.has(keyOf(row))) seen.set(keyOf(row), row);
  }
  return [...seen.values()];
};

export const getAppById = async (req, res) => {
  try {
    const { id } = req.params;

    const app = await App.findOne({
      where: isUUID(id) ? { id } : { appId: id },
      attributes: [
        "id",
        "platform",
        "appId",
        "appType",
        "title",
        "developer",
        "developerId",
        "category",
        "description",
        "iconUrl",
        "storeUrl",
        "websiteUrl",
        "privacyPolicyUrl",
        "contentRating",
        "releaseDate",
        "lastFetchedAt",
        "isAvailable",
        "createdAt",
        "updatedAt",
      ],

      include: [
        {
          association: "availabilities",
          include: [
            {
              association: "country",
              attributes: ["code", "name", "currencyCode"],
            },
          ],
        },
        {
          association: "metrics",
          separate: true,
          limit: 30,
          order: [["recordedAt", "DESC"]],
          include: [
            {
              association: "country",
              attributes: ["code", "name", "currencyCode"],
            },
          ],
        },
        {
          association: "rankings",
          separate: true,
          limit: 50,
          order: [
            ["recordedAt", "DESC"],
            ["rank", "ASC"],
          ],
          include: [
            {
              association: "country",
              attributes: ["code", "name"],
            },
          ],
        },
      ],
    });

    if (!app) {
      return res.status(404).json({
        success: false,
        message: "App not found.",
      });
    }

    const data = app.get({ plain: true });
    data.metrics = latestBy(data.metrics || [], (m) => m.countryCode);
    data.rankings = latestBy(
      data.rankings || [],
      (r) => `${r.countryCode}:${r.chartType}`,
    );

    return res.status(200).json({
      success: true,
      app: data,
    });
  } catch (error) {
    console.error("Get app details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch app details.",
    });
  }
};

export const getAppOverview = async (req, res) => {
  try {
    const { id } = req.params;

    const app = await App.findOne({
      where: isUUID(id) ? { id } : { appId: id },

      attributes: [
        "id",
        "platform",
        "appId",
        "appType",
        "title",
        "developer",
        "developerId",
        "category",
        "description",
        "iconUrl",
        "storeUrl",
        "releaseDate",
        "lastFetchedAt",
        "isAvailable",
        "createdAt",
      ],

      include: [
        {
          association: "availabilities",
          include: [
            {
              association: "country",
              attributes: ["code", "name", "currencyCode"],
            },
          ],
        },
        {
          association: "metrics",
          separate: true,
          limit: 100,
          order: [["recordedAt", "DESC"]],
          attributes: [
            "id",
            "countryCode",
            "averageRating",
            "ratingCount",
            "reviewCount",
            "installs",
            "downloadsEstimate",
            "estimatedRevenue",
            "currency",
            "recordedAt",
          ],
          include: [
            {
              association: "country",
              attributes: ["code", "name", "currencyCode"],
            },
          ],
        },
      ],
    });

    if (!app) {
      return res.status(404).json({
        success: false,
        message: "App not found.",
      });
    }

    const appData = app.get({ plain: true });

    const metrics = appData.metrics || [];
    const availabilities = appData.availabilities || [];

    // Latest metric for each country
    const latestMetricsMap = new Map();

    for (const metric of metrics) {
      if (!latestMetricsMap.has(metric.countryCode)) {
        latestMetricsMap.set(metric.countryCode, metric);
      }
    }

    const latestMetricsByCountry = Array.from(latestMetricsMap.values());

    // Most recent metric across all countries
    const latestMetric = metrics[0] || null;

    // Remove nested data from basic app object
    delete appData.metrics;
    delete appData.availabilities;

    return res.status(200).json({
      success: true,

      app: appData,

      overview: {
        latestMetric,
        latestMetricsByCountry,

        availableCountries: availabilities,

        totalCountriesAvailable: availabilities.length,

        lastDataUpdate: appData.lastFetchedAt,
      },
    });
  } catch (error) {
    console.error("Get app overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch app overview.",
    });
  }
};

export const getAppGrowth = async (req, res) => {
  try {
    const { id } = req.params;
    const { country } = req.query;

    // Validate country filter
    if (country && !/^[A-Za-z]{2}$/.test(country)) {
      return res.status(400).json({
        success: false,
        message: "Country must be a valid 2-letter country code.",
      });
    }

    // Find app and its historical metrics
    const app = await App.findOne({
      where:
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          id,
        )
          ? { id }
          : { appId: id },
      attributes: ["id", "platform", "appId", "title", "developer"],
      include: [
        {
          association: "metrics",
          separate: true,
          where: country ? { countryCode: country.toUpperCase() } : undefined,
          attributes: [
            "countryCode",
            "averageRating",
            "ratingCount",
            "installs",
            "estimatedRevenue",
            "currency",
            "recordedAt",
          ],
          order: [["recordedAt", "DESC"]],
          limit: 200,
        },
      ],
    });

    if (!app) {
      return res.status(404).json({
        success: false,
        message: "App not found.",
      });
    }

    const metrics = app.metrics || [];

    if (metrics.length === 0) {
      return res.status(200).json({
        success: true,
        status: "no_metrics",
        message: "No historical metrics available for this app.",
        app: {
          id: app.id,
          platform: app.platform,
          appId: app.appId,
          title: app.title,
          developer: app.developer,
        },
        growth: [],
      });
    }

    // Convert metric values safely for calculations
    const toNumber = (value) => {
      if (value === null || value === undefined) return null;

      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    };

    // Calculate growth between two snapshots
    const calculateGrowth = (current, previous) => {
      const currentValue = toNumber(current);
      const previousValue = toNumber(previous);

      if (currentValue === null || previousValue === null) {
        return {
          currentValue,
          previousValue,
          change: null,
          growthPercentage: null,
        };
      }

      const change = currentValue - previousValue;

      return {
        currentValue,
        previousValue,
        change,
        growthPercentage:
          previousValue === 0
            ? null
            : Number(((change / previousValue) * 100).toFixed(2)),
      };
    };

    // Group historical records by country
    const countryGroups = {};

    for (const metric of metrics) {
      const code = metric.countryCode;

      if (!countryGroups[code]) {
        countryGroups[code] = [];
      }

      countryGroups[code].push(metric);
    }

    const growth = Object.entries(countryGroups).map(
      ([countryCode, records]) => {
        // Records are already ordered newest first
        const current = records[0];
        const previous = records[1];

        if (!previous) {
          return {
            countryCode,
            status: "insufficient_history",
            message: "At least two historical records are required.",
            currentDate: current.recordedAt,
            previousDate: null,
            daysBetween: null,
            metrics: {
              rating: null,
              ratingCount: null,
              installs: null,
              estimatedRevenue: null,
            },
          };
        }

        const currentDate = new Date(`${current.recordedAt}T00:00:00Z`);

        const previousDate = new Date(`${previous.recordedAt}T00:00:00Z`);

        const daysBetween = Math.round(
          (currentDate.getTime() - previousDate.getTime()) /
            (1000 * 60 * 60 * 24),
        );

        return {
          countryCode,
          status: "success",
          currentDate: current.recordedAt,
          previousDate: previous.recordedAt,
          daysBetween,
          currency: current.currency,
          metrics: {
            rating: calculateGrowth(
              current.averageRating,
              previous.averageRating,
            ),
            ratingCount: calculateGrowth(
              current.ratingCount,
              previous.ratingCount,
            ),
            installs: calculateGrowth(current.installs, previous.installs),
            estimatedRevenue: calculateGrowth(
              current.estimatedRevenue,
              previous.estimatedRevenue,
            ),
          },
        };
      },
    );

    const successfulCountries = growth.filter(
      (item) => item.status === "success",
    ).length;

    const overallStatus =
      successfulCountries === 0
        ? "insufficient_history"
        : successfulCountries === growth.length
          ? "success"
          : "partial";

    return res.status(200).json({
      success: true,
      status: overallStatus,
      app: {
        id: app.id,
        platform: app.platform,
        appId: app.appId,
        title: app.title,
        developer: app.developer,
      },
      summary: {
        totalCountries: growth.length,
        countriesWithGrowth: successfulCountries,
        countriesWithoutHistory: growth.length - successfulCountries,
      },
      growth,
    });
  } catch (error) {
    console.error("App growth error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to calculate app growth.",
    });
  }
};

export const compareApps = async (req, res) => {
  try {
    const { ids, country } = req.query;

    if (!ids || typeof ids !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please provide app IDs.",
      });
    }

    const appIds = [
      ...new Set(
        ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    ];

    if (appIds.length < 2 || appIds.length > 5) {
      return res.status(400).json({
        success: false,
        message: "You must compare between 2 and 5 apps.",
      });
    }

    if (country && !/^[A-Za-z]{2}$/.test(country)) {
      return res.status(400).json({
        success: false,
        message: "Country must be a valid 2-letter country code.",
      });
    }

    const apps = await Promise.all(
      appIds.map((appId) => {
        const isUUID =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            appId,
          );

        return App.findOne({
          where: isUUID ? { id: appId } : { appId },
          attributes: [
            "id",
            "platform",
            "appId",
            "appType",
            "title",
            "developer",
            "developerId",
            "category",
            "iconUrl",
            "storeUrl",
            "releaseDate",
            "isAvailable",
          ],
          include: [
            {
              association: "metrics",
              separate: true,
              where: country
                ? { countryCode: country.toUpperCase() }
                : undefined,
              attributes: [
                "countryCode",
                "averageRating",
                "ratingCount",
                "reviewCount",
                "installs",
                "downloadsEstimate",
                "estimatedRevenue",
                "currency",
                "recordedAt",
              ],
              order: [["recordedAt", "DESC"]],
              limit: 200,
            },
          ],
        });
      }),
    );

    const missingApps = apps
      .map((app, index) => (app ? null : appIds[index]))
      .filter(Boolean);

    if (missingApps.length > 0) {
      return res.status(404).json({
        success: false,
        message: "Some apps were not found.",
        missingApps,
      });
    }

    const comparison = apps.map((app) => {
      const countryMetrics = {};

      // Latest metric for each country
      for (const metric of app.metrics || []) {
        if (!countryMetrics[metric.countryCode]) {
          countryMetrics[metric.countryCode] = metric;
        }
      }

      return {
        id: app.id,
        appId: app.appId,
        platform: app.platform,
        appType: app.appType,
        title: app.title,
        developer: app.developer,
        developerId: app.developerId,
        category: app.category,
        iconUrl: app.iconUrl,
        storeUrl: app.storeUrl,
        releaseDate: app.releaseDate,
        isAvailable: app.isAvailable,
        latestMetricsByCountry: countryMetrics,
      };
    });

    return res.status(200).json({
      success: true,
      totalApps: comparison.length,
      countryFilter: country ? country.toUpperCase() : null,
      comparison,
    });
  } catch (error) {
    console.error("App comparison error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to compare apps.",
    });
  }
};

export const getRankings = async (req, res) => {
  const { country = "US", platform = "ios", chartType = "free" } = req.query;

  if (
    typeof country !== "string" ||
    !/^[A-Za-z]{2}$/.test(country) ||
    !["ios", "android"].includes(platform) ||
    !["free", "paid", "grossing"].includes(chartType)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid country, platform or chartType.",
    });
  }

  const where = { countryCode: country.toUpperCase(), chartType };
  const include = {
    association: "app",
    where: { platform },
    attributes: [
      "id",
      "appId",
      "platform",
      "title",
      "developer",
      "category",
      "iconUrl",
    ],
  };

  // Sab se naya din jis ka data mojood hai
  const latest = await AppRanking.findOne({
    where,
    include,
    order: [["recordedAt", "DESC"]],
  });

  const rankings = latest
    ? await AppRanking.findAll({
        where: { ...where, recordedAt: latest.recordedAt },
        include,
        attributes: ["rank"],
        order: [["rank", "ASC"]],
      })
    : [];

  res.json({
    success: true,
    country: where.countryCode,
    platform,
    chartType,
    recordedAt: latest?.recordedAt ?? null,
    rankings,
  });
};

export const getRankHistory = async (req, res) => {
  const { id } = req.params;
  const country = String(req.query.country || "US").toUpperCase();
  const chartType = String(req.query.chartType || "free");

  if (
    !/^[A-Z]{2}$/.test(country) ||
    !["free", "paid", "grossing"].includes(chartType)
  ) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid country or chartType." });
  }

  const app = await App.findOne({ where: isUUID(id) ? { id } : { appId: id } });
  if (!app)
    return res.status(404).json({ success: false, message: "App not found." });

  const rows = await AppRanking.findAll({
    where: { appId: app.id, countryCode: country, chartType },
    attributes: ["rank", "recordedAt"],
    order: [["recordedAt", "DESC"]],
    limit: 90,
    raw: true,
  });

  res.json({ success: true, history: rows.reverse() });
};

export const getAsoAudit = async (req, res) => {
  const { id } = req.params;
  const app = await App.findOne({
    where: isUUID(id) ? { id } : { appId: id },
    include: {
      association: "metrics",
      separate: true,
      order: [["recordedAt", "DESC"]],
      limit: 30,
    },
  });
  if (!app)
    return res.status(404).json({ success: false, message: "App not found." });
  // Description ke baghair audit ka matlab nahi
  if (!app.description) return res.json({ success: true, audit: null });

  const title = app.title || "";
  const text = app.description;
  const latest = app.metrics[0];
  const check = (label, passed, points, tip) => ({
    label,
    passed,
    points,
    tip,
  });

  const checks = [
    check(
      "Title length",
      title.length >= 15 && title.length <= 30,
      15,
      "Use 15 to 30 characters.",
    ),
    check(
      "Keyword in title",
      /[:\-–|]/.test(title),
      10,
      "Add a short keyword phrase after the brand name.",
    ),
    check(
      "Description length",
      text.length >= 1000,
      20,
      "Write at least 1,000 characters.",
    ),
    check(
      "Strong opening",
      text.split("\n")[0].length <= 170,
      15,
      "Keep the first line short and clear.",
    ),
    check(
      "Easy to scan",
      (text.match(/\n/g) || []).length >= 5,
      15,
      "Break the text into short sections.",
    ),
    check(
      "Rating 4.0 or higher",
      Number(latest?.averageRating) >= 4,
      15,
      "Fix common complaints and ask happy users to rate.",
    ),
    check(
      "Enough ratings",
      Number(latest?.ratingCount) >= 100,
      10,
      "Prompt users to rate at a good moment.",
    ),
  ];

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.points : 0), 0);
  res.json({ success: true, audit: { score, checks } });
};
