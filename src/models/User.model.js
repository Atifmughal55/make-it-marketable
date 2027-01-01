import { DataTypes } from "sequelize";
import bcrypt from "bcryptjs";
import sequelize from "../config/database.js";

// Yeh fields kabhi API response mein nahi jani chahiye
const SECRET_FIELDS = [
  "password",
  "refreshTokenHash",
  "tokenVersion",
  "resetTokenHash",
  "resetTokenExpiresAt",
  "verifyTokenHash",
  "verifyTokenExpiresAt",
  "failedLoginAttempts",
  "lockedUntil",
  "googleId",
  "facebookId",
];

const User = sequelize.define(
  "User",
  {
    // UUID: ID ka andaza lagana mushkil
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: { len: [2, 80] },
    },
    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
      // Email hamesha lowercase save ho
      set(value) {
        this.setDataValue("email", String(value).trim().toLowerCase());
      },
    },
    password: { type: DataTypes.STRING, allowNull: false },
    role: {
      type: DataTypes.ENUM("user", "admin"),
      allowNull: false,
      defaultValue: "user",
    },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    isEmailVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    // Brute force rokne ke liye
    failedLoginAttempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    lockedUntil: DataTypes.DATE,
    lastLoginAt: DataTypes.DATE,

    // Sessions, password reset aur email verification (tokens sirf hash)
    tokenVersion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    refreshTokenHash: DataTypes.STRING,
    resetTokenHash: DataTypes.STRING,
    resetTokenExpiresAt: DataTypes.DATE,
    verifyTokenHash: DataTypes.STRING,
    verifyTokenExpiresAt: DataTypes.DATE,
    googleId: { type: DataTypes.STRING, unique: true },
    facebookId: { type: DataTypes.STRING, unique: true },
  },
  {
    tableName: "users",
    paranoid: true, // delete par record mitta nahi, deletedAt lagta hai
    defaultScope: { attributes: { exclude: SECRET_FIELDS } },
    hooks: {
      beforeSave: async (user) => {
        if (user.changed("password")) {
          user.password = await bcrypt.hash(user.password, 12);
        }
      },
    },
  },
);

// Response banate waqt secrets hata do
User.prototype.toJSON = function () {
  const data = { ...this.get() };
  SECRET_FIELDS.forEach((field) => delete data[field]);
  return data;
};

export default User;
