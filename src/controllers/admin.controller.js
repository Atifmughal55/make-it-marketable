import { Op, fn, col } from "sequelize";
import validator from "validator";
import { App, CollectionRun, Country, User } from "../models/index.js";
import { runDailyCollection } from "../services/collectionScheduler.service.js";
import { randomUUID } from "crypto";
import { CreditWallet, CreditTransaction } from "../models/Credit.model.js";
import { changeCredits } from "../services/credit.service.js";
import FeaturePrice from "../models/FeaturePrice.model.js"; // imports mein
import { DEFAULTS, getPrices } from "../services/price.service.js";
import Payment from "../models/Payment.model.js";
import UserSession from "../models/UserSession.model.js";

export const getStats = async (req, res) => {
  const [users, apps, android, ios, lastRun] = await Promise.all([
    User.count(),
    App.count(),
    App.count({ where: { platform: "android" } }),
    App.count({ where: { platform: "ios" } }),
    CollectionRun.findOne({ order: [["startedAt", "DESC"]] }),
  ]);
  res.json({ success: true, stats: { users, apps, android, ios, lastRun } });
};

export const getUsers = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  const { count, rows } = await User.findAndCountAll({
    where: search
      ? {
          [Op.or]: [
            { name: { [Op.iLike]: `%${search}%` } },
            { email: { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {},
    order: [["createdAt", "DESC"]],
    limit: 25,
    offset: (page - 1) * 25,
    paranoid: false,
  });

  res.json({ success: true, total: count, page, users: rows });
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { role, isActive } = req.body || {};
  const fail = (status, message) =>
    res.status(status).json({ success: false, message });

  if (!validator.isUUID(id)) return fail(400, "Invalid user id.");
  // Admin khud ko lock na kar de
  if (id === req.user.id)
    return fail(400, "You cannot change your own account.");
  if (role !== undefined && !["user", "admin"].includes(role))
    return fail(400, "Invalid role.");
  if (isActive !== undefined && typeof isActive !== "boolean")
    return fail(400, "isActive must be true or false.");

  const user = await User.findByPk(id);
  if (!user) return fail(404, "User not found.");

  await user.update(
    { role, isActive },
    { fields: ["role", "isActive"].filter((f) => req.body[f] !== undefined) },
  );
  res.json({ success: true, user });
};

const notFound = (res, what) =>
  res.status(404).json({ success: false, message: `${what} not found.` });

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

export const updateApp = async (req, res) => {
  if (!validator.isUUID(req.params.id))
    return badRequest(res, "Invalid app id.");
  const app = await App.findByPk(req.params.id);
  if (!app) return notFound(res, "App");

  const allowed = ["title", "developer", "category", "appType", "isAvailable"];
  const fields = allowed.filter((key) => req.body?.[key] !== undefined);
  if (!fields.length) return badRequest(res, "Nothing to update.");
  if (
    fields.includes("appType") &&
    !["app", "game"].includes(req.body.appType)
  ) {
    return badRequest(res, "Invalid appType.");
  }

  await app.update(req.body, { fields });
  res.json({ success: true, app });
};

export const deleteApp = async (req, res) => {
  if (!validator.isUUID(req.params.id))
    return badRequest(res, "Invalid app id.");
  const app = await App.findByPk(req.params.id);
  if (!app) return notFound(res, "App");

  await app.destroy(); // metrics, rankings aur availability bhi delete hongi
  res.json({ success: true, message: "App deleted." });
};

export const getRuns = async (req, res) => {
  const runs = await CollectionRun.findAll({
    order: [["startedAt", "DESC"]],
    limit: 50,
  });
  res.json({ success: true, runs });
};

export const startCollection = (req, res) => {
  runDailyCollection(); // background mein chalegi
  res.status(202).json({ success: true, message: "Collection requested." });
};

export const getCountries = async (req, res) => {
  const countries = await Country.findAll({ order: [["name", "ASC"]] });
  res.json({ success: true, countries });
};

export const restoreUser = async (req, res) => {
  if (!validator.isUUID(req.params.id))
    return badRequest(res, "Invalid user id.");
  const user = await User.findByPk(req.params.id, { paranoid: false });
  if (!user) return notFound(res, "User");

  await user.restore();
  res.json({ success: true, user });
};

export const getUserWallet = async (req, res) => {
  const userId = req.params.id;
  if (!validator.isUUID(userId)) return badRequest(res, "Invalid user id.");

  const [wallet, history] = await Promise.all([
    CreditWallet.findByPk(userId),
    CreditTransaction.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
      limit: 100,
    }),
  ]);
  res.json({ success: true, balance: wallet?.balance ?? 0, history });
};

export const adjustCredits = async (req, res) => {
  const { id } = req.params;
  const { amount, reason } = req.body || {};

  if (!validator.isUUID(id)) return badRequest(res, "Invalid user id.");
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) {
    return badRequest(
      res,
      "amount must be a non-zero whole number (max 100000).",
    );
  }
  if (
    typeof reason !== "string" ||
    reason.trim().length < 3 ||
    reason.length > 200
  ) {
    return badRequest(res, "reason must be 3 to 200 characters.");
  }
  if (!(await User.findByPk(id))) return notFound(res, "User");

  // Balance kam pare to global error handler 402 dega
  const balance = await changeCredits(
    id,
    amount,
    "admin_adjust",
    `admin:${req.user.id}:${randomUUID()}`,
    reason.trim(),
  );
  res.json({ success: true, balance });
};

export const setPrice = async (req, res) => {
  const { key } = req.params;
  const { cost } = req.body || {};
  if (!Object.hasOwn(DEFAULTS, key)) return notFound(res, "Feature");
  if (!Number.isInteger(cost) || cost < 0 || cost > 1000) {
    return badRequest(res, "cost must be a whole number from 0 to 1000.");
  }
  await FeaturePrice.upsert({ key, cost });
  res.json({ success: true, prices: await getPrices() });
};

export const getBusinessStats = async (req, res) => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
  }).format(new Date());
  const startOfDay = new Date(`${today}T00:00:00+05:00`);

  const [revenue, pending, issued, spent, outstanding, claims, active] =
    await Promise.all([
      Payment.findAll({
        where: { status: "approved" },
        attributes: [
          "currency",
          [fn("SUM", col("amount")), "total"],
          [fn("COUNT", col("id")), "count"],
        ],
        group: ["currency"],
        raw: true,
      }),
      Payment.count({ where: { status: "pending" } }),
      CreditTransaction.sum("amount", { where: { amount: { [Op.gt]: 0 } } }),
      CreditTransaction.sum("amount", { where: { amount: { [Op.lt]: 0 } } }),
      CreditWallet.sum("balance"),
      CreditTransaction.count({
        where: { type: "daily_claim", createdAt: { [Op.gte]: startOfDay } },
      }),
      UserSession.count({
        distinct: true,
        col: "userId",
        where: { updatedAt: { [Op.gte]: startOfDay } },
      }),
    ]);

  // Feature ke hisaab se kharch
  const usage = await CreditTransaction.findAll({
    where: { amount: { [Op.lt]: 0 }, type: { [Op.ne]: "admin_adjust" } },
    attributes: [
      "type",
      [fn("COUNT", col("id")), "uses"],
      [fn("SUM", col("amount")), "credits"],
    ],
    group: ["type"],
    raw: true,
  });

  res.json({
    success: true,
    revenue,
    pendingPayments: pending,
    credits: {
      issued: issued || 0,
      spent: Math.abs(spent || 0),
      outstanding: outstanding || 0,
    },
    today: { claims, activeUsers: active },
    usage: usage.map((u) => ({
      feature: u.type,
      uses: Number(u.uses),
      credits: Math.abs(Number(u.credits)),
    })),
  });
};
