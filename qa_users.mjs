export default async function run(page, ui) {
  await page.goto('http://localhost:8000/login');
  await page.waitForSelector('.demo-chip', { timeout: 10000 });
  await page.locator('.demo-chip', { hasText: 'Admin' }).first().click();
  await page.locator('button[type=submit]').click();
  await page.waitForURL('**/dashboard', { timeout: 15000 }).catch(() => { });
  await page.waitForTimeout(1500);
  await page.locator('a', { hasText: 'Users' }).first().click();
  await page.waitForTimeout(2000);
  const text = await page.locator('main').innerText();
  const rows = await page.locator('.data-table tbody tr').count();
  const addBtn = await page.locator('button', { hasText: 'Add User' }).count();
  return { url: page.url(), rows, addBtn, text: text.slice(0, 900) };
}
