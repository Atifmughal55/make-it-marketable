import "dotenv/config";
import { Country as CountryList } from "country-state-city";
import CountryModel from "../models/Country.model.js";
import sequelize from "../config/database.js";

const seedCountries = async () => {
  try {
    await sequelize.authenticate();

    const countries = CountryList.getAllCountries();

    const countryData = countries.map((country) => ({
      code: country.isoCode,
      name: country.name,
      currencyCode: country.currency || null,
      region: country.region || null,
      subregion: country.subregion || null,
      isActive: true,
    }));

    await CountryModel.bulkCreate(countryData, {
      updateOnDuplicate: ["name", "currencyCode", "region", "subregion"],
    });

    console.log(`${countryData.length} countries seeded successfully.`);
  } catch (error) {
    console.error("Country seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
};

seedCountries();
