import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const CollectionRun = sequelize.define(
  "CollectionRun",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    source: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },

    countryCode: {
      type: DataTypes.STRING(2),
      allowNull: false,
    },

    searchTerm: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    status: {
      type: DataTypes.ENUM("running", "success", "partial", "failed"),
      allowNull: false,
      defaultValue: "running",
    },

    totalFound: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    totalCreated: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    totalUpdated: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    totalSkipped: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    totalFailed: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },

    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    errorMessage: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "collection_runs",
    indexes: [
      {
        fields: ["source", "countryCode", "status"],
      },
      {
        fields: ["startedAt"],
      },
      {
        fields: ["status", "startedAt"],
      },
    ],
  },
);

export default CollectionRun;
