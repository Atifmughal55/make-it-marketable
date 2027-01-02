import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

export default sequelize.define(
  "FeaturePrice",
  {
    key: { type: DataTypes.STRING(30), primaryKey: true },
    cost: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0, max: 1000 },
    },
  },
  { tableName: "feature_prices" },
);
