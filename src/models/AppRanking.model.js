import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AppRanking = sequelize.define(
  "AppRanking",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    appId: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    countryCode: {
      type: DataTypes.STRING(2),
      allowNull: false,
    },

    chartType: {
      type: DataTypes.ENUM("free", "paid", "grossing"),
      allowNull: false,
    },

    category: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    rank: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
      },
    },

    recordedAt: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
  },
  {
    tableName: "app_rankings",

    indexes: [
      {
        name: "app_rankings_app_country_chart_category_date_uq",
        unique: true,
        fields: ["appId", "countryCode", "chartType", "category", "recordedAt"],
      },
      {
        name: "app_rankings_country_chart_date_idx",
        fields: ["countryCode", "chartType", "recordedAt"],
      },
    ],
  },
);

export default AppRanking;
