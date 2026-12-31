import googlePlay from "@mradex77/google-play-scraper";

const testAppDetails = async () => {
  try {
    console.log("Fetching Google Play app details...");

    const app = await googlePlay.app({
      appId: "com.openai.chatgpt",
      country: "us",
      lang: "en",
    });

    console.log({
      appId: app.appId,
      title: app.title,
      developer: app.developer,
      score: app.score,
      ratings: app.ratings,
      reviews: app.reviews,
      installs: app.installs,
      minInstalls: app.minInstalls,
      maxInstalls: app.maxInstalls,
      genre: app.genre,
      description: app.description?.substring(0, 200),
      icon: app.icon,
      url: app.url,
      released: app.released,
      updated: app.updated,
    });
  } catch (error) {
    console.error("App details failed:", error.message);
  }
};

testAppDetails();
