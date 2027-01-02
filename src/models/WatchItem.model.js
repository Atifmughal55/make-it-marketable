import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import App from "./App.model.js"; // apni App model file ka sahi naam check karein

const ref = (model) => ({
  type: DataTypes.UUID,
  primaryKey: true,
  references: { model, key: "id" },
  onDelete: "CASCADE",
});

const WatchItem = sequelize.define(
  "WatchItem",
  { userId: ref("users"), appId: ref("apps") },
  { tableName: "watch_items" },
);

WatchItem.belongsTo(App, {
  as: "app",
  foreignKey: "appId",
  constraints: false,
});
export default WatchItem;
