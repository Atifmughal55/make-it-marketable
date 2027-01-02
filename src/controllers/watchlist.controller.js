import validator from "validator";
import WatchItem from "../models/WatchItem.model.js";
import { App, AppMetric } from "../models/index.js";

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

// Har country ke aakhri do snapshots ka farq
const changes = async (appId) => {
  const rows = await AppMetric.findAll({
    where: { appId },
    order: [["recordedAt", "DESC"]],
    limit: 60,
  });
  const byCountry = {};
  for (const row of rows) (byCountry[row.countryCode] ??= []).push(row);

  const diff = (a, b) =>
    a == null || b == null ? null : Number((a - b).toFixed(2));
  return Object.entries(byCountry).map(([country, [now, before]]) => ({
    country,
    rating: now.averageRating,
    ratingChange: diff(now.averageRating, before?.averageRating),
    ratingCountChange: diff(now.ratingCount, before?.ratingCount),
    installsChange: diff(now.installs, before?.installs),
    updatedAt: now.recordedAt,
  }));
};

export const getWatchlist = async (req, res) => {
  const items = await WatchItem.findAll({
    where: { userId: req.user.id },
    include: {
      model: App,
      as: "app",
      attributes: ["id", "appId", "platform", "title", "developer", "iconUrl"],
    },
    order: [["createdAt", "DESC"]],
  });
  const apps = await Promise.all(
    items.map(async ({ app }) => ({
      ...app.toJSON(),
      changes: await changes(app.id),
    })),
  );
  res.json({ success: true, apps });
};

export const addToWatchlist = async (req, res) => {
  const { appId } = req.params; // database wali UUID "id"
  if (!validator.isUUID(appId) || !(await App.findByPk(appId))) {
    return fail(res, 404, "App not found.");
  }
  const where = { userId: req.user.id, appId };
  if (!(await WatchItem.findOne({ where }))) {
    if ((await WatchItem.count({ where: { userId: req.user.id } })) >= 20) {
      return fail(res, 400, "Watchlist limit is 20 apps.");
    }
    await WatchItem.findOrCreate({ where });
  }
  res.json({ success: true });
};

export const removeFromWatchlist = async (req, res) => {
  const { appId } = req.params;
  if (validator.isUUID(appId)) {
    await WatchItem.destroy({ where: { userId: req.user.id, appId } });
  }
  res.json({ success: true });
};
