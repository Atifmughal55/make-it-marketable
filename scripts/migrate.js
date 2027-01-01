import "dotenv/config";
import path from "path";
import { pathToFileURL } from "url";
import { Umzug, SequelizeStorage } from "umzug";
import sequelize from "../src/config/database.js";

const umzug = new Umzug({
  migrations: {
    glob: "src/migrations/*.js",
    resolve: ({ name, path: file, context }) => {
      const load = () => import(pathToFileURL(path.resolve(file)).href);
      return {
        name,
        up: async () => (await load()).up(context),
        down: async () => (await load()).down(context),
      };
    },
  },
  context: sequelize,
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

try {
  await umzug.up();
  console.log("Migrations complete.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
