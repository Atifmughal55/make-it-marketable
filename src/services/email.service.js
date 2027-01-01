import crypto from "crypto";

export const hashToken = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");

const sendEmail = async ({ to, subject, text }) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        email: process.env.MAIL_FROM_EMAIL,
        name: process.env.MAIL_FROM_NAME,
      },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Brevo ${response.status}: ${await response.text()}`);
  }
};

export const sendVerificationEmail = async (user) => {
  const token = crypto.randomBytes(32).toString("hex");
  await user.update({
    verifyTokenHash: hashToken(token),
    verifyTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const link = `${process.env.APP_URL}/api/v1/auth/verify-email?token=${token}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your email",
    text: `Verify your Make it Marketable account (link expires in 24 hours):\n${link}`,
  });
};
