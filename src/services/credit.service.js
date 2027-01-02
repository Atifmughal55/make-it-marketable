import sequelize from "../config/database.js";
import { CreditWallet, CreditTransaction } from "../models/Credit.model.js";

// amount positive = credit, negative = kharch
export const changeCredits = (userId, amount, type, reference) =>
  sequelize.transaction(async (transaction) => {
    await CreditWallet.findOrCreate({ where: { userId }, transaction });
    // Row lock: do requests aik saath balance na bigaren
    const wallet = await CreditWallet.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const balance = wallet.balance + amount;
    if (balance < 0) {
      throw Object.assign(new Error("Not enough credits"), { status: 402 });
    }

    await CreditTransaction.create(
      { userId, amount, balanceAfter: balance, type, reference },
      { transaction },
    );
    await wallet.update({ balance }, { transaction });
    return balance;
  });
