import UserSession from "../models/UserSession.model.js";

export const up = async () => {
  await UserSession.sync();
};
export const down = async () => {};
