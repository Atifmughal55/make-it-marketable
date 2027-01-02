import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import User from "./User.model.js";

const Payment = sequelize.define(
  "Payment",
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "RESTRICT",
    },
    packageName: { type: DataTypes.STRING(50), allowNull: false },
    credits: { type: DataTypes.INTEGER, allowNull: false },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    currency: { type: DataTypes.STRING(3), allowNull: false },
    transactionRef: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "pending",
    },
    reviewedBy: DataTypes.UUID,
    note: DataTypes.STRING(200),
  },
  {
    tableName: "payments",
    indexes: [{ fields: ["userId"] }, { fields: ["status"] }],
  },
);

Payment.belongsTo(User, {
  as: "user",
  foreignKey: "userId",
  constraints: false,
});
export default Payment;
