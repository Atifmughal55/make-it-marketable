import Payment from "../models/Payment.model.js";

export const up = async () => {
  await Payment.sync();
};
export const down = async () => {};
