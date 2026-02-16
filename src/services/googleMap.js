import { launchBrowser, newBrowserContext } from "../core/browser.js";
import { randomDelay } from "../utils/delay.js";
import GoogleMapJob from "../models/googleMapJob.js";
import Lead from "../models/Lead.js";

export async function bvisitGoogleMaps({ url, userId, jobId, maxResults = 10 }) {
  let browser;

  try {
    console.log("1233====");

    browser = await launchBrowser();
    const context = await newBrowserContext(browser);
    const page = await context.newPage();

    await page.goto(url, { waitUntil: "domcontentloaded" });

    const resultsFeed = page.locator('div[role="feed"][aria-label^="Results"]');
    await resultsFeed.waitFor({ timeout: 20000 });
    console.log("==resultsFeed==", resultsFeed);

    const collected = new Map();
    let prevSize = 0;
    while (collected.size < maxResults) {
      const cards = await page.$$(`div[role="article"].Nv2PK`);

      for (const card of cards) {
        console.log("collected.size---0", collected.size, maxResults);

        if (collected.size >= maxResults) break;

        const data = await card.evaluate((el) => {
          const text = (s) => el.querySelector(s)?.textContent?.trim() || null;
          const addressSpan = Array.from(
            el.querySelectorAll(".W4Efsd span span"),
          )
            .map((s) => s.textContent.trim())
            .find((t) => /\d/.test(t)); // pick text with numbers
          const address = Array.from(el.querySelectorAll('.W4Efsd span span'))
            .map(s => s.textContent.trim())
            .filter(t => t && !['Open 24 hours', 'Dine-in', 'Delivery'].includes(t))
            .join(', ');
          return {
            name: text(".qBF1Pd"),
            rating: el.querySelector(".MW4etd")?.textContent || null,
            reviews:
              el.querySelector(".UY7F9")?.textContent?.replace(/[()]/g, "") ||
              null,
            category: text(".W4Efsd span span"),
            // address: text(".W4Efsd span:last-child"),
            address: address || null,

            phone: text(".UsdlK"),
            website: el.querySelector('a[data-value="Website"]')?.href || null,
            placeUrl: el.querySelector("a.hfpxzc")?.href || null,
          };
        });
        console.log("collected---222", collected);

        if (data.placeUrl && !collected.has(data.placeUrl)) {
          collected.set(data.placeUrl, data);
        }
      }
      if (collected.size === prevSize) {
        console.log("No new results, breaking the loop.");
        break;
      }
      prevSize = collected.size;
      await resultsFeed.evaluate((el) => el.scrollBy(0, el.scrollHeight));
      await randomDelay(2000, 4000);
    }

    const leads = Array.from(collected.values());

    for (const lead of leads) {
      await Lead.updateOne(
        { placeUrl: lead.placeUrl },
        {
          ...lead,
          user: userId,
          jobId: jobId,
        },
        { upsert: true },
      );
    }

    await GoogleMapJob.findByIdAndUpdate(jobId, {
      status: "completed",
      totalResults: leads.length,
    });

    return { success: true, count: leads.length };
  } catch (err) {
    console.log("err======", err);

    await GoogleMapJob.findByIdAndUpdate(jobId, { status: "failed" });
    throw err;
  } finally {
    console.log("finally======");
    if (browser) await browser.close();
  }
}
 
 
export async function bbvisitGoogleMaps({
  url,
  userId,
  jobId,
  maxResults = 10,
}) {
  let browser;

  try {
    browser = await launchBrowser();
    const context = await newBrowserContext(browser);
    const page = await context.newPage();

    await page.goto(url, { waitUntil: "domcontentloaded" });

    const resultsFeed = page.locator(
      'div[role="feed"][aria-label^="Results"]'
    );
    await resultsFeed.waitFor({ timeout: 20000 });

    const collected = new Map();
    let prevSize = 0;

    while (collected.size < maxResults) {
      const cards = await page.$$('div[role="article"].Nv2PK');

      for (const card of cards) {
        if (collected.size >= maxResults) break;

        /* ================= CARD DATA (STABLE) ================= */

        const cardData = await card.evaluate((el) => {
          const text = (sel) =>
            el.querySelector(sel)?.textContent?.trim() || null;

          const categoryBlock = el.querySelectorAll('.W4Efsd span span');

          return {
            name: text('.qBF1Pd'),
            rating: text('.MW4etd'),
            reviews: text('.UY7F9')?.replace(/[()]/g, '') || null,
            category: categoryBlock?.[0]?.textContent?.trim() || null,
            shortAddress: categoryBlock?.[1]?.textContent?.trim() || null,
          };
        });

        const link = await card.$('a.hfpxzc');
        if (!link) continue;

        const placeUrlFromCard = await link.getAttribute('href');
        if (placeUrlFromCard && collected.has(placeUrlFromCard)) continue;

        /* ================= CLICK CARD ================= */

        await link.click({ delay: 200 });
        await page.waitForTimeout(1500);

        /* ================= POPUP DATA ================= */

        const infoPanel = page.locator(
          'div.m6QErb[role="region"][aria-label^="Information for"]'
        );

        if ((await infoPanel.count()) === 0) {
          console.log('⚠️ Popup not loaded for:', cardData.name);
          continue;
        }

        await infoPanel.waitFor({ timeout: 10000 });

        const popupData = await infoPanel.evaluate((panel) => {
          const getByItemId = (id) =>
            panel
              .querySelector(`[data-item-id="${id}"] .Io6YTe`)
              ?.textContent?.trim() || null;

          const phone =
            panel.querySelector('[data-item-id^="phone"] .Io6YTe')
              ?.textContent?.trim() ||
            panel.querySelector('a[href^="tel:"]')?.innerText?.trim() ||
            null;

          return {
            address: getByItemId('address'),
            phone,
            plusCode: getByItemId('oloc'),
            website:
              panel.querySelector('a[data-item-id="authority"]')?.href ||
              null,
          };
        });

        const placeUrl = page.url();

        const finalData = {
          ...cardData,
          ...popupData,
          placeUrl,
        };

        if (placeUrl && !collected.has(placeUrl)) {
          collected.set(placeUrl, finalData);
        }

        await page.waitForTimeout(1200);
      }

      if (collected.size === prevSize) break;
      prevSize = collected.size;

      await resultsFeed.evaluate((el) =>
        el.scrollBy(0, el.scrollHeight)
      );
      await page.waitForTimeout(2500);
    }

    const leads = Array.from(collected.values());

    for (const lead of leads) {
      await Lead.updateOne(
        { placeUrl: lead.placeUrl },
        { ...lead, user: userId, jobId },
        { upsert: true }
      );
    }

    await GoogleMapJob.findByIdAndUpdate(jobId, {
      status: "completed",
      totalResults: leads.length,
    });

    return { success: true, count: leads.length };
  } catch (err) {
    console.error('ERROR:', err);
    await GoogleMapJob.findByIdAndUpdate(jobId, { status: "failed" });
    throw err;
  } finally {
    if (browser) await browser.close();
  }
}


export async function visitGoogleMaps({
  url,
  userId,
  jobId,
  maxResults = 10,
}) {
  let browser;

  // ===== Helper Functions =====
  const extractLatLngFromUrl = (url) => {
    const match = url.match(/@([-.\d]+),([-.\d]+),/);
    if (!match) return null;

    return {
      lat: parseFloat(match[1]),
      lng: parseFloat(match[2]),
    };
  };

  const getDistanceKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;

    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  try {
    const centerCoords = extractLatLngFromUrl(url);
    if (!centerCoords) throw new Error("Invalid Google Maps URL");

    browser = await launchBrowser();
    const context = await newBrowserContext(browser);
    const page = await context.newPage();

    await page.goto(url, { waitUntil: "domcontentloaded" });

    const resultsFeed = page.locator(
      'div[role="feed"][aria-label^="Results"]'
    );
    await resultsFeed.waitFor({ timeout: 20000 });

    const collected = new Map();
    let prevSize = 0;

    while (collected.size < maxResults) {
      const cards = await page.$$('div[role="article"].Nv2PK');

      for (const card of cards) {
        if (collected.size >= maxResults) break;

        /* ================= CARD DATA (STABLE) ================= */

        const cardData = await card.evaluate((el) => {
          const text = (sel) =>
            el.querySelector(sel)?.textContent?.trim() || null;

          const categoryBlock = el.querySelectorAll('.W4Efsd span span');

          return {
            name: text('.qBF1Pd'),
            rating: text('.MW4etd'),
            reviews: text('.UY7F9')?.replace(/[()]/g, '') || null,
            category: categoryBlock?.[0]?.textContent?.trim() || null,
            shortAddress: categoryBlock?.[1]?.textContent?.trim() || null,
          };
        });

        const link = await card.$('a.hfpxzc');
        if (!link) continue;

        const placeUrlFromCard = await link.getAttribute('href');
        if (placeUrlFromCard && collected.has(placeUrlFromCard)) continue;

        /* ================= CLICK CARD ================= */

        await link.click({ delay: 200 });
        await page.waitForTimeout(1500);

        /* ================= POPUP DATA ================= */

        const infoPanel = page.locator(
          'div.m6QErb[role="region"][aria-label^="Information for"]'
        );

        if ((await infoPanel.count()) === 0) {
          console.log('⚠️ Popup not loaded for:', cardData.name);
          continue;
        }

        await infoPanel.waitFor({ timeout: 10000 });

        const popupData = await infoPanel.evaluate((panel) => {
          const getByItemId = (id) =>
            panel
              .querySelector(`[data-item-id="${id}"] .Io6YTe`)
              ?.textContent?.trim() || null;

          const phone =
            panel.querySelector('[data-item-id^="phone"] .Io6YTe')
              ?.textContent?.trim() ||
            panel.querySelector('a[href^="tel:"]')?.innerText?.trim() ||
            null;

          return {
            address: getByItemId('address'),
            phone,
            plusCode: getByItemId('oloc'),
            website:
              panel.querySelector('a[data-item-id="authority"]')?.href ||
              null,
          };
        });

        const placeUrl = page.url();
        const placeCoords = extractLatLngFromUrl(placeUrl);

        if (!placeCoords) continue;

        const distance = getDistanceKm(
          centerCoords.lat,
          centerCoords.lng,
          placeCoords.lat,
          placeCoords.lng
        );

        // ===== RADIUS FILTER (4 KM) =====
        if (distance > 4) {
          continue;
        }

        const finalData = {
          ...cardData,
          ...popupData,
          placeUrl,
          distanceKm: distance.toFixed(2),
        };

        if (placeUrl && !collected.has(placeUrl)) {
          collected.set(placeUrl, finalData);
        }

        await page.waitForTimeout(1200);
      }

      if (collected.size === prevSize) break;
      prevSize = collected.size;

      await resultsFeed.evaluate((el) =>
        el.scrollBy(0, el.scrollHeight)
      );
      await page.waitForTimeout(2500);
    }

    const leads = Array.from(collected.values());

    for (const lead of leads) {
      await Lead.updateOne(
        { placeUrl: lead.placeUrl },
        { ...lead, user: userId, jobId },
        { upsert: true }
      );
    }

    await GoogleMapJob.findByIdAndUpdate(jobId, {
      status: "completed",
      totalResults: leads.length,
    });

    return { success: true, count: leads.length };
  } catch (err) {
    console.error('ERROR:', err);
    await GoogleMapJob.findByIdAndUpdate(jobId, { status: "failed" });
    throw err;
  } finally {
    if (browser) await browser.close();
  }
}


/**
 * Get all leads by jobId
 * @param {String} jobId
 * @returns {Array} leads
 */
export async function getLeadsByJobId(jobId) {
  if (!jobId) throw new Error("jobId is required");

  return await Lead.find({ jobId }).sort({ createdAt: -1 }).lean(); // return plain JSON
}
