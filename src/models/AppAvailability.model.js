import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const AppAvailability = sequelize.define(
  "AppAvailability",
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

    source: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },

    storeUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    firstSeenAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },

    lastSeenAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },

    isAvailable: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "app_availabilities",
    indexes: [
      {
        unique: true,
        fields: ["appId", "countryCode"],
      },
      {
        fields: ["countryCode", "isAvailable"],
      },
    ],
  },
);

export default AppAvailability;
