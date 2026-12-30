import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Country = sequelize.define(
  "Country",
  {
    // ISO 3166-1 alpha-2 code: US, PK, GB, AE
    code: {
      type: DataTypes.STRING(2),
      primaryKey: true,
      allowNull: false,
    },

    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },

    // Country ki default currency
    currencyCode: {
      type: DataTypes.STRING(3),
      allowNull: true,
    },

    region: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    subregion: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },

    // Dashboard filter mein country show karni hai ya nahi
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "countries",
    timestamps: true,
  },
);

export default Country;
