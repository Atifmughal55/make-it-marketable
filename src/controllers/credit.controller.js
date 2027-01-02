import { CreditWallet, CreditTransaction } from "../models/Credit.model.js";
import {
  changeCredits,
  grantWelcomeBonus,
} from "../services/credit.service.js";

const DAILY = 10;
const day = (time = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(time);

export const getWallet = async (req, res) => {
  await grantWelcomeBonus(req.user);
  const userId = req.user.id;
  const [wallet, claimed, history] = await Promise.all([
    CreditWallet.findByPk(userId),
    CreditTransaction.count({ where: { userId, reference: `daily:${day()}` } }),
    CreditTransaction.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
      limit: 20,
    }),
  ]);

  res.json({
    success: true,
    balance: wallet?.balance ?? 0,
    canClaim: req.user.isEmailVerified && !claimed,
    nextClaimAt: claimed
      ? `${day(Date.now() + 86400000)}T00:00:00+05:00`
      : null,
    history,
  });
};

export const claimDaily = async (req, res) => {
  await grantWelcomeBonus(req.user);
  if (!req.user.isEmailVerified) {
    return res.status(403).json({ message: "Verify your email first" });
  }
  try {
    const balance = await changeCredits(
      req.user.id,
      DAILY,
      "daily_claim",
      `daily:${day()}`,
    );
    res.json({ success: true, added: DAILY, balance });
  } catch (error) {
    if (error.name !== "SequelizeUniqueConstraintError") throw error;
    res.status(409).json({ message: "Already claimed today" });
  }
};
