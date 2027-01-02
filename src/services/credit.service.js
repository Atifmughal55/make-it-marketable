import sequelize from "../config/database.js";
import { CreditWallet, CreditTransaction } from "../models/Credit.model.js";

const WELCOME = 30;

// amount positive = credit, negative = kharch
export const changeCredits = (
  userId,
  amount,
  type,
  reference,
  note,
  parent,
) => {
  const run = async (transaction) => {
    await CreditWallet.findOrCreate({ where: { userId }, transaction });
    const wallet = await CreditWallet.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const balance = wallet.balance + amount;
    if (balance < 0)
      throw Object.assign(new Error("Not enough credits"), { status: 402 });

    await CreditTransaction.create(
      { userId, amount, balanceAfter: balance, type, reference, note },
      { transaction },
    );
    await wallet.update({ balance }, { transaction });
    return balance;
  };
  return parent ? run(parent) : sequelize.transaction(run);
};
export const grantWelcomeBonus = async (user) => {
  if (!user.isEmailVerified) return;

  const given = await CreditTransaction.count({
    where: { userId: user.id, reference: "welcome" },
  });
  if (given) return;

  try {
    await changeCredits(user.id, WELCOME, "welcome_bonus", "welcome");
  } catch (error) {
    // Do requests saath aayein to database doosri ko rok dega
    if (error.name !== "SequelizeUniqueConstraintError") throw error;
  }
};
