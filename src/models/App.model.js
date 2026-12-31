import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const App = sequelize.define(
  "App",
  {
    // Hamari database ki unique ID
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    // Google Play ya Apple App Store
    platform: {
      type: DataTypes.ENUM("android", "ios"),
      allowNull: false,
    },

    // Android: com.example.app
    // Apple: App Store track ID
    appId: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    // App ya Game
    appType: {
      type: DataTypes.ENUM("app", "game"),
      allowNull: false,
      defaultValue: "app",
    },

    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    developer: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    developerId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    category: {
      type: DataTypes.STRING(100),
      allowNull: true,
      defaultValue: "all",
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    iconUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    storeUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    websiteUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    privacyPolicyUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    contentRating: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },

    releaseDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },

    lastFetchedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    isAvailable: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "apps",

    indexes: [
      {
        unique: true,
        fields: ["platform", "appId"],
      },
      {
        fields: ["platform", "category"],
      },
      {
        fields: ["releaseDate"],
      },
      {
        fields: ["developerId"],
      },
    ],
  },
);

export default App;
