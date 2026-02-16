import fs from 'fs/promises';
import path from 'path';
import { logger } from './logger.js';
import { COOKIES_DIR } from './saveCookies.js';

function normalizeSameSite(value) {
  if (!value) return 'Lax';

  const v = value.toLowerCase();

  if (v === 'strict') return 'Strict';
  if (v === 'lax') return 'Lax';
  if (v === 'none') return 'None';

  return 'Lax'; // fallback
}

export async function loadCookies(context, _id) {
  try {
    const cookiesPath = path.join(COOKIES_DIR, `${_id}.json`);

    logger.info(`🍪 Loading cookies for account: ${_id}`);

    const fileData = await fs.readFile(cookiesPath, "utf-8");
    let cookies = JSON.parse(fileData);

    if (!Array.isArray(cookies) || cookies.length === 0) {
      logger.warn(`⚠️ Cookies file empty for account: ${_id}`);
      return false;
    }

    // ✅ Fix sameSite issue (Playwright requirement)
    cookies = cookies.map((cookie) => ({
      ...cookie,
      sameSite: normalizeSameSite(cookie.sameSite),
    }));

    await context.addCookies(cookies);

    logger.info(`✅ Cookies loaded successfully for account: ${_id}`);
    return true;
  } catch (error) {
    logger.warn(`⚠️ No cookies found for account: ${_id}`);
    return false;
  }
}
 

export async function bloadCookies(context,_id) {
  try {
    const cookiesPath = path.resolve('src/cookies.json');

    logger.info('🍪 Loading cookies from file');

    const fileData = await fs.readFile(cookiesPath, 'utf-8');
    let cookies = JSON.parse(fileData);

    if (!Array.isArray(cookies) || cookies.length === 0) {
      logger.warn('⚠️ Cookies file is empty or invalid');
      return;
    }

    // ✅ FIX sameSite issue
    cookies = cookies.map(cookie => ({
      ...cookie,
      sameSite: normalizeSameSite(cookie.sameSite),
    }));

    await context.addCookies(cookies);

    logger.info('✅ Cookies successfully loaded into browser context');
  } catch (error) {
    logger.error('❌ Failed to load cookies', {
      message: error.message,
      stack: error.stack,
    });
  }
}
