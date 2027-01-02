import validator from "validator";
import CreditPackage from "../models/CreditPackage.model.js";

const FIELDS = [
  "name",
  "credits",
  "price",
  "currency",
  "playProductId",
  "isActive",
];

// Admin ko sab, user ko sirf active
export const listPackages = (all) => async (req, res) => {
  const packages = await CreditPackage.findAll({
    where: all ? {} : { isActive: true },
    order: [["price", "ASC"]],
  });
  res.json({ success: true, packages });
};

const save = async (res, work, status = 200) => {
  try {
    res.status(status).json({ success: true, package: await work() });
  } catch (error) {
    if (!error.name?.startsWith("Sequelize")) throw error;
    res.status(400).json({ success: false, message: "Invalid package data." });
  }
};

export const createPackage = (req, res) =>
  save(
    res,
    () => CreditPackage.create(req.body || {}, { fields: ["id", ...FIELDS] }),
    201,
  );

export const updatePackage = async (req, res) => {
  const item =
    validator.isUUID(req.params.id) &&
    (await CreditPackage.findByPk(req.params.id));
  if (!item)
    return res
      .status(404)
      .json({ success: false, message: "Package not found." });

  const fields = FIELDS.filter((key) => req.body?.[key] !== undefined);
  await save(res, () => item.update(req.body, { fields }));
};
