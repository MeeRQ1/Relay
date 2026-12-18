import { chromium } from 'playwright-core';

export function destination(query) {
  const url = new URL('https://www.google.com/');
  if (query) {
    url.pathname = '/search';
    url.searchParams.set('q',query);
  }
  url.searchParams.set('hl','en');
  return url.href;
}

export function allowed(address) {
  const url = new URL(address);
  return ['https://www.google.com','https://www.gstatic.com','https://ssl.gstatic.com'].includes(url.origin)
    && url.protocol === 'https:' && !url.username && !url.password;
}

export async function requestGoogle(query) {
  const browser = await chromium.launch({timeout:10000, executablePath:process.env.CHROME_PATH, proxy:process.env.BROWSER_PROXY ? {server:process.env.BROWSER_PROXY} : undefined});
  try {
    const page = await browser.newPage({serviceWorkers:'block',acceptDownloads:false});
    await page.route('**/*', route => {
      const r = route.request();
      return allowed(r.url()) && (!r.isNavigationRequest() || new URL(r.url()).origin === 'https://www.google.com')
        ? route.continue() : route.abort();
    });
    await page.routeWebSocket('**/*', socket => socket.close());
    const response = await page.goto(destination(query),{timeout:15000, waitUntil:'domcontentloaded'});
    if (!response?.ok() || !allowed(page.url())) throw Error('Google unavailable');
    if (!query) {
      await page.locator('[name=q]').first().waitFor({timeout:5000});
      return {preview:await snapshot(page)};
    }
    await page.locator('a h3').first().waitFor({timeout:8000}).catch(() => {});
    const results = await page.evaluate(() => {
      const seen = new Set(), items = [];
      for (const heading of document.querySelectorAll('a h3')) {
        const link = heading.closest('a');
        if (!link.href || !heading.innerText.trim()) continue;
        const url = new URL(link.href);
        if (!['https:', 'http:'].includes(url.protocol) || seen.has(url.href)) continue;
        seen.add(url.href);
        items.push({title:heading.innerText,href:url.href});
      }
      return items.slice(0,15);
    });
    if (!results.length) return {preview:await snapshot(page)};
    return {results};
  } finally {
    await browser.close();
  }
}

async function snapshot(page) {
  if(new URL(page.url()).origin !== 'https://www.google.com') throw Error('Unexpected origin');
  return (await page.screenshot({type:'jpeg',quality:85,timeout:5000})).toString('base64');
}
