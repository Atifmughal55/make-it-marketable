import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

export default sequelize.define(
  "UserSession",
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
      onDelete: "CASCADE",
    },
    tokenHash: { type: DataTypes.STRING, allowNull: false },
    userAgent: DataTypes.STRING,
    expiresAt: { type: DataTypes.DATE, allowNull: false },
  },
  { tableName: "user_sessions", indexes: [{ fields: ["userId"] }] },
);
