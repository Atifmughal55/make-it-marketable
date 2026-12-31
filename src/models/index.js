import User from "./User.model.js";
import App from "./App.model.js";
import AppMetric from "./AppMetric.model.js";
import AppRanking from "./AppRanking.model.js";
import Country from "./Country.model.js";
import AppAvailability from "./AppAvailability.model.js";
import CollectionRun from "./CollectionRun.model.js";
// One App has many Metrics
App.hasMany(AppMetric, {
  foreignKey: "appId",
  as: "metrics",
  onDelete: "CASCADE",
});

// Each Metric belongs to one App
AppMetric.belongsTo(App, {
  foreignKey: "appId",
  as: "app",
});

// One App has many Rankings
App.hasMany(AppRanking, {
  foreignKey: "appId",
  as: "rankings",
  onDelete: "CASCADE",
});

// Each Ranking belongs to one App
AppRanking.belongsTo(App, {
  foreignKey: "appId",
  as: "app",
});

App.hasMany(AppAvailability, {
  foreignKey: "appId",
  as: "availabilities",
  onDelete: "CASCADE",
});

AppAvailability.belongsTo(App, {
  foreignKey: "appId",
  as: "app",
});

Country.hasMany(CollectionRun, {
  foreignKey: "countryCode",
  sourceKey: "code",
  as: "collectionRuns",
});

CollectionRun.belongsTo(Country, {
  foreignKey: "countryCode",
  targetKey: "code",
  as: "country",
});
for (const Model of [AppMetric, AppRanking, AppAvailability]) {
  Country.hasMany(Model, { foreignKey: "countryCode", sourceKey: "code" });
  Model.belongsTo(Country, {
    foreignKey: "countryCode",
    targetKey: "code",
    as: "country",
  });
}
export {
  User,
  App,
  AppMetric,
  AppRanking,
  Country,
  AppAvailability,
  CollectionRun,
};
