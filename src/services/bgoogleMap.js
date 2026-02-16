import { launchBrowser, newBrowserContext } from "../core/browser.js";
 
import {   randomDelay } from "../utils/delay.js";




export async function visitGoogleMapS(url) {
  let browser;

  try {
    browser = await launchBrowser();
    const context = await newBrowserContext(browser);
    const page = await context.newPage();

    const MAPS_URL =url ||
      "https://www.google.com/maps/search/power+epc+companies/@30.7285466,76.6384425,13z/data=!3m1!4b1";

    // 1️⃣ Open Google Maps search
    await page.goto(MAPS_URL, { waitUntil: "domcontentloaded" });

    // 2️⃣ Wait for results feed
    const resultsFeed = page.locator(
      'div[role="feed"][aria-label^="Results"]'
    );
    await resultsFeed.waitFor({ timeout: 20000 });

    console.log("✅ Results feed loaded");

    const collected = new Map(); // avoid duplicates
    const MAX_RESULTS = 30;

    // 3️⃣ Scroll results panel & collect data
    while (collected.size < MAX_RESULTS) {
      const cards = await page.$$(
        'div[role="article"].Nv2PK'
      );

      for (const card of cards) {
        if (collected.size >= MAX_RESULTS) break;

        const data = await card.evaluate((el) => {
          const getText = (sel) =>
            el.querySelector(sel)?.textContent?.trim() || null;

          const name = getText(".qBF1Pd");
          const rating = el.querySelector(".MW4etd")?.textContent || null;
          const reviews =
            el.querySelector(".UY7F9")?.textContent?.replace(/[()]/g, "") ||
            null;

          const category = getText(".W4Efsd span span");
          const address = getText(".W4Efsd span:last-child");
          const phone = getText(".UsdlK");

          const website =
            el.querySelector('a[data-value="Website"]')?.href || null;

          const placeUrl =
            el.querySelector("a.hfpxzc")?.href || null;

          return {
            name,
            rating,
            reviews,
            category,
            address,
            phone,
            website,
            placeUrl,
          };
        });

        if (data?.placeUrl && !collected.has(data.placeUrl)) {
          collected.set(data.placeUrl, data);
        }
      }

      // Scroll the LEFT results panel
      await resultsFeed.evaluate((el) => {
        el.scrollBy(0, el.scrollHeight);
      });

      await randomDelay(2000, 4000);
    }

    const results = Array.from(collected.values());
    console.log("📍 Collected businesses:", results);

    return {
      success: true,
      count: results.length,
      results,
      url: page.url(),
    };
  } catch (error) {
    console.error("❌ Google Maps error:", error.message);
    return {
      success: false,
      error: error.message,
    };
  } finally {
    if (browser) {
      await browser.close();
      console.log("🧹 Browser closed");
    }
  }
}

 