import { App } from "../models/index.js";

export const getApps = async (req, res) => {
  try {
    const apps = await App.findAll({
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
      ],
      order: [["createdAt", "DESC"]],
      limit: 25,
    });

    res.status(200).json({
      success: true,
      total: apps.length,
      apps,
    });
  } catch (error) {
    console.error("Get apps error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch apps.",
    });
  }
};
