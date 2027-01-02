import validator from "validator";
import sequelize from "../config/database.js";
import Payment from "../models/Payment.model.js";
import CreditPackage from "../models/CreditPackage.model.js";
import { User } from "../models/index.js";
import { changeCredits } from "../services/credit.service.js";

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

export const createPayment = async (req, res) => {
  const { packageId, transactionRef } = req.body || {};
  if (!req.user.isEmailVerified)
    return fail(res, 403, "Verify your email first");

  const ref =
    typeof transactionRef === "string"
      ? transactionRef.trim().toUpperCase()
      : "";
  if (!/^[A-Z0-9-]{6,80}$/.test(ref))
    return fail(res, 400, "Invalid transaction ID.");

  const item =
    typeof packageId === "string" &&
    validator.isUUID(packageId) &&
    (await CreditPackage.findOne({ where: { id: packageId, isActive: true } }));
  if (!item) return fail(res, 404, "Package not found.");

  const pending = await Payment.count({
    where: { userId: req.user.id, status: "pending" },
  });
  if (pending >= 3)
    return fail(res, 429, "You already have 3 pending payments.");

  try {
    // Price aur credits database se, user se kabhi nahi
    const payment = await Payment.create({
      userId: req.user.id,
      packageName: item.name,
      credits: item.credits,
      amount: item.price,
      currency: item.currency,
      transactionRef: ref,
    });
    res.status(201).json({ success: true, payment });
  } catch (error) {
    if (error.name !== "SequelizeUniqueConstraintError") throw error;
    fail(res, 409, "This transaction ID is already submitted.");
  }
};

export const myPayments = async (req, res) => {
  const payments = await Payment.findAll({
    where: { userId: req.user.id },
    order: [["createdAt", "DESC"]],
    limit: 50,
  });
  res.json({
    success: true,
    instructions: process.env.PAYMENT_INSTRUCTIONS || "",
    payments,
  });
};

export const allPayments = async (req, res) => {
  const payments = await Payment.findAll({
    include: {
      model: User,
      as: "user",
      attributes: ["name", "email"],
      paranoid: false,
    },
    order: [["createdAt", "DESC"]],
    limit: 100,
  });
  res.json({ success: true, payments });
};

export const reviewPayment = async (req, res) => {
  const { id } = req.params;
  const { status, note } = req.body || {};
  if (!validator.isUUID(id) || !["approved", "rejected"].includes(status)) {
    return fail(res, 400, "status must be approved or rejected.");
  }

  const done = await sequelize.transaction(async (transaction) => {
    // Sirf pending payment, is liye double approve nahi ho sakta
    const [count, [payment]] = await Payment.update(
      {
        status,
        reviewedBy: req.user.id,
        note: String(note || "").slice(0, 200),
      },
      { where: { id, status: "pending" }, returning: true, transaction },
    );
    if (count && status === "approved") {
      await changeCredits(
        payment.userId,
        payment.credits,
        "purchase",
        `payment:${id}`,
        payment.packageName,
        transaction,
      );
    }
    return count;
  });

  if (!done) return fail(res, 409, "Payment not found or already reviewed.");
  res.json({ success: true, status });
};
