import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const positive = {
  type: DataTypes.INTEGER,
  allowNull: false,
  validate: { min: 1, isInt: true },
};

export default sequelize.define(
  "CreditPackage",
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: { len: [2, 50] },
    },
    credits: positive,
    price: positive, // poore rupees
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "PKR",
    },
    playProductId: { type: DataTypes.STRING(100), unique: true }, // Play Billing ke liye
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { tableName: "credit_packages" },
);
