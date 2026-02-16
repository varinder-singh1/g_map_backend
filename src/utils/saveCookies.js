import fs from "fs";
import path from "path";

export const COOKIES_DIR = path.resolve(process.cwd(), "cookies");

export function saveCookiesById(instagramId, cookies) {
  if (!fs.existsSync(COOKIES_DIR)) {
    fs.mkdirSync(COOKIES_DIR, { recursive: true });
  }

  const filePath = path.join(COOKIES_DIR, `${instagramId}.json`);

  fs.writeFileSync(filePath, JSON.stringify(cookies, null, 2));
}
