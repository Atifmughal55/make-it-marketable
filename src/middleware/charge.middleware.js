import crypto from "crypto";
import { CreditTransaction } from "../models/Credit.model.js";
import {
  changeCredits,
  grantWelcomeBonus,
} from "../services/credit.service.js";
import { getPrices } from "../services/price.service.js";
const day = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(
    new Date(),
  );

export const charge =
  ({ type, price, key, hasData }) =>
  async (req, res, next) => {
    if (req.user.role === "admin") return next();

    const userId = req.user.id;
    const hash = crypto.createHash("sha1").update(key(req)).digest("hex");
    const reference = `${type}:${hash}:${day()}`;

    // Aaj pehle hi khareed chuka hai to free
    if (await CreditTransaction.count({ where: { userId, reference } }))
      return next();
    await grantWelcomeBonus(req.user);
    const amount = (await getPrices())[price(req)];
    const send = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 400 || !hasData(body)) return send(body);

      changeCredits(userId, -amount, type, reference)
        .then(() => send(body))
        .catch((error) => {
          if (error.name === "SequelizeUniqueConstraintError")
            return send(body);
          if (error.status !== 402) console.error("Charge failed:", error);
          res.status(error.status || 500);
          send({
            success: false,
            message:
              error.status === 402
                ? "Not enough credits"
                : "Something went wrong.",
          });
        });
      return res;
    };
    next();
  };
