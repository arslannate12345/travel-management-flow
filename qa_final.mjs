export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  await page.goto('http://localhost:8000/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.demo-chip', { timeout: 60000 });
  await page.locator('.demo-chip', { hasText: 'Employee' }).first().click();
  await page.locator('button[type=submit]').click();
  for (let i = 0; i < 60; i++) {
    if (!page.url().includes('/login')) break;
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(2000);
  await page.locator('.sidebar-nav a', { hasText: 'My Trips' }).first().click();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'trip_record.png', fullPage: true });
  const text = await page.locator('body').innerText();
  // verify all odometer images actually loaded
  const imgs = await page.evaluate(() =>
    [...document.querySelectorAll('img[alt="Start odometer"], img[alt="End odometer"]')].map(i => ({
      alt: i.alt, complete: i.complete, w: i.naturalWidth, src: i.src.split('/').pop()
    }))
  );
  return { errors, imgs, hasStart: text.includes('Start Reading'), hasEnd: text.includes('End Reading') };
}
