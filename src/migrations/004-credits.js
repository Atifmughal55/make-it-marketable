import { CreditWallet, CreditTransaction } from "../models/Credit.model.js";

export const up = async () => {
  await CreditWallet.sync();
  await CreditTransaction.sync();
};
export const down = async () => {};
