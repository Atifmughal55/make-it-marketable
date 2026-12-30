import { User } from "../models/index.js";

export const register = async (req, res) => {
  // Sirf yeh 3 fields lo, "role" user se kabhi nahi lena
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res
      .status(400)
      .json({ message: "Name, email and password are required" });
  }

  // bcrypt 72 bytes se aage nahi parhta
  if (password.length < 10 || Buffer.byteLength(password) > 72) {
    return res
      .status(400)
      .json({ message: "Password must be 10 to 72 characters" });
  }

  try {
    const user = await User.create({ name: name.trim(), email, password });
    return res.status(201).json({ user }); // toJSON secrets hata deta hai
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ message: "Email already registered" });
    }
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({ message: "Invalid name or email" });
    }
    throw error;
  }
};
