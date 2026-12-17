export default async function run(page, ui) {
  await page.goto('http://localhost:8000/login');
  await page.waitForSelector('.demo-chip', { timeout: 10000 });
  await page.locator('.demo-chip', { hasText: 'GM' }).first().click();
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/dashboard', { timeout: 15000 }).catch(() => { });
  await page.waitForTimeout(2000);
  // navigate via sidebar link (proper SPA navigation)
  await page.locator('a', { hasText: 'Reports & Analytics' }).first().click();
  await page.waitForTimeout(4000);
  const text = await page.locator('main').innerText();
  return { url: page.url(), text: text.slice(0, 1800) };
}
