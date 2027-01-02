import FeaturePrice from "../models/FeaturePrice.model.js";

export const DEFAULTS = {
  growth: 8,
  compare2: 5,
  compareMany: 10,
  opportunity: 15,
  rising: 10,
  gap: 10,
  aso: 10,
};

export const getPrices = async () => {
  const rows = await FeaturePrice.findAll({ raw: true });
  return {
    ...DEFAULTS,
    ...Object.fromEntries(rows.map((r) => [r.key, r.cost])),
  };
};
