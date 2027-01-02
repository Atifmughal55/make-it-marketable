import CreditPackage from "../models/CreditPackage.model.js";

export const up = async () => {
  await CreditPackage.sync();
};
export const down = async () => {};
