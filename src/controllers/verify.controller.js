import { Op } from "sequelize";
import { User } from "../models/index.js";
import { hashToken, sendVerificationEmail } from "../services/email.service.js";

const readToken = (req) =>
  /^[a-f0-9]{64}$/.test(req.query.token) ? req.query.token : null;

// Sirf button dikhao, taake email scanner khud verify na kar de
export const showVerify = (req, res) => {
  const token = readToken(req);
  if (!token) return res.status(400).send("Invalid link.");

  res.send(`<form method="post" action="?token=${token}">
    <button>Verify my email</button></form>`);
};

export const confirmVerify = async (req, res) => {
  const token = readToken(req);
  const user =
    token &&
    (await User.unscoped().findOne({
      where: {
        verifyTokenHash: hashToken(token),
        verifyTokenExpiresAt: { [Op.gt]: new Date() },
      },
    }));

  if (!user) return res.status(400).send("Link is invalid or expired.");

  await user.update({
    isEmailVerified: true,
    verifyTokenHash: null,
    verifyTokenExpiresAt: null,
  });
  res.send("Email verified. You can return to the app.");
};

export const resendVerify = async (req, res) => {
  if (req.user.isEmailVerified) {
    return res.json({ message: "Already verified" });
  }
  await sendVerificationEmail(req.user);
  res.json({ message: "Verification email sent" });
};
