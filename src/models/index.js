import User from "./User.model.js";
import App from "./App.model.js";
import AppMetric from "./AppMetric.model.js";
import AppRanking from "./AppRanking.model.js";
import Country from "./Country.model.js";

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

export { User, App, AppMetric, AppRanking, Country };
