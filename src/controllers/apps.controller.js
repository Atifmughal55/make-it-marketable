import { Op, literal } from "sequelize";
import { App } from "../models/index.js";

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
    const {
      search,
      platform,
      country,
      category,
      appType,
      minRating,
      sortBy = "createdAt",
      order = "DESC",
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

    // Build database filters
    const where = {};

    if (parsedMinRating !== null) {
      where[Op.and] = [literal(`${latestRating.val} >= ${parsedMinRating}`)];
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
      ],
      distinct: true,
      order:
        sortBy === "rating"
          ? [[latestRating, sortOrder]]
          : sortBy === "ratingCount"
            ? [[latestRatingCount, sortOrder]]
            : [[sortBy, sortOrder]],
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

    return res.status(200).json({
      success: true,
      app,
    });
  } catch (error) {
    console.error("Get app details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch app details.",
    });
  }
};
