import WatchItem from "../models/WatchItem.model.js";

export const up = async () => {
  await WatchItem.sync();
};
export const down = async () => {};
