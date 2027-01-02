import { DataTypes } from "sequelize";

export const up = async (sequelize) => {
  const q = sequelize.getQueryInterface();
  const columns = await q.describeTable("credit_transactions");
  if (!columns.note) {
    await q.addColumn("credit_transactions", "note", {
      type: DataTypes.STRING(200),
    });
  }
};
export const down = async () => {};
