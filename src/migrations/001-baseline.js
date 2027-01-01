import {
  User,
  Country,
  App,
  AppMetric,
  AppRanking,
  AppAvailability,
  CollectionRun,
} from "../models/index.js";

// Mojooda tables: jo hain wo waise hi rahenge, jo nahi wo banenge
export const up = async () => {
  for (const model of [
    User,
    Country,
    App,
    AppMetric,
    AppRanking,
    AppAvailability,
    CollectionRun,
  ]) {
    await model.sync();
  }
};

// Baseline kabhi tables delete nahi karti
export const down = async () => {};
