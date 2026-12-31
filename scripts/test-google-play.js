import googlePlay from "@mradex77/google-play-scraper";

const testGooglePlay = async () => {
  try {
    console.log("Searching Google Play apps...");

    const apps = await googlePlay.search({
      term: "productivity",
      num: 10,
      lang: "en",
      country: "us",
    });

    console.log(`Total apps found: ${apps.length}`);

    console.log(
      apps.map((app) => ({
        appId: app.appId,
        title: app.title,
        developer: app.developer,
        score: app.score,
        ratings: app.ratings,
        icon: app.icon,
        url: app.url,
      })),
    );
  } catch (error) {
    console.error("Google Play search failed:", error.message);
  }
};

testGooglePlay();
