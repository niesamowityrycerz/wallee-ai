require("dotenv").config();

const isProductionBuild =
  process.env.EAS_BUILD_PROFILE === "production" ||
  process.env.APP_ENV === "production";

if (isProductionBuild) {
  require("dotenv").config({ path: ".env.production", override: true });
}

const appJson = require("./app.json");

const extraFromAppJson = appJson.expo.extra ?? {};

module.exports = () => ({
  ...appJson,
  expo: {
    ...appJson.expo,
    extra: {
      ...extraFromAppJson,
      apiUrl: process.env.EXPO_PUBLIC_API_URL ?? extraFromAppJson.apiUrl,
    },
  },
});
