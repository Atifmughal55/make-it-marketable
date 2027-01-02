import FeaturePrice from "../models/FeaturePrice.model.js";

export const up = async () => {
  await FeaturePrice.sync();
};
export const down = async () => {};
