import { DataTypes } from "sequelize";

export const up = async (sequelize) => {
  const q = sequelize.getQueryInterface();
  const columns = await q.describeTable("users");

  if (!columns.verifyTokenHash) {
    await q.addColumn("users", "verifyTokenHash", { type: DataTypes.STRING });
  }
  if (!columns.verifyTokenExpiresAt) {
    await q.addColumn("users", "verifyTokenExpiresAt", {
      type: DataTypes.DATE,
    });
  }
};

export const down = async () => {};
