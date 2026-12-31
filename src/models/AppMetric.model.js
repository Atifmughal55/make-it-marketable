import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AppMetric = sequelize.define(
  "AppMetric",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // Kis app ka metric hai
    appId: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    // Country: US, UK, PK, UAE etc.
    countryCode: {
      type: DataTypes.STRING(2),
      allowNull: false,
    },

    // App ki average rating
    averageRating: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
    },

    ratingCount: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },

    reviewCount: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },

    // Hamara estimated download data
    downloadsEstimate: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },

    // Estimated revenue
    estimatedRevenue: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: true,
    },

    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "USD",
    },
    installs: {
      type: DataTypes.BIGINT,
      allowNull: true, // iOS par nahi milta
    },
    // Ye record kis date ka hai?
    recordedAt: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
  },
  {
    tableName: "app_metrics",

    indexes: [
      {
        unique: true,
        fields: ["appId", "countryCode", "recordedAt"],
      },
      {
        fields: ["countryCode", "recordedAt"],
      },
      {
        fields: ["recordedAt"],
      },
    ],
  },
);

export default AppMetric;
