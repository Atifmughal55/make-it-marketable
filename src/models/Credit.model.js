import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const userId = {
  type: DataTypes.UUID,
  allowNull: false,
  references: { model: "users", key: "id" },
  onDelete: "CASCADE",
};

export const CreditWallet = sequelize.define(
  "CreditWallet",
  {
    userId: { ...userId, primaryKey: true },
    balance: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 },
    },
  },
  { tableName: "credit_wallets" },
);

export const CreditTransaction = sequelize.define(
  "CreditTransaction",
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    userId,
    amount: { type: DataTypes.INTEGER, allowNull: false },
    balanceAfter: { type: DataTypes.INTEGER, allowNull: false },
    type: { type: DataTypes.STRING(30), allowNull: false },
    reference: { type: DataTypes.STRING(100), allowNull: false },
    note: DataTypes.STRING(200),
  },
  {
    tableName: "credit_transactions",
    // Ek reference par sirf ek dafa credit
    indexes: [{ unique: true, fields: ["userId", "reference"] }],
  },
);
