import { chromium } from 'playwright';

export async function launchBrowser() {
  const browser = await chromium.launch({
    headless: process.env.HEADLESS === 'true',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
    ],
  });

  return browser;
}

export async function newBrowserContext(browser) {
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 }, // common in India
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    javaScriptEnabled: true,
  });

  // Extra headers (must match locale)
  // await context.setExtraHTTPHeaders({
  //   Accept:
  //     'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
  //   'Accept-Language': 'en-IN,en;q=0.9',
  //   'Upgrade-Insecure-Requests': '1',
  // });

  return context;
}


