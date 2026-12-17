const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  let snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'employee');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'employee');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });

  await page.evaluate(() => { history.pushState({}, '', '/documents'); });
  await page.reload({ waitUntil: 'commit' });
  // Watch what auth API responses happen
  const resp = [];
  page.on('response', (r) => { if (r.url().includes('/api/')) resp.push({ u: r.url(), s: r.status() }); });
  await page.waitForTimeout(3000);
  out.push({ path: await page.evaluate(() => location.pathname).catch(() => 'nav'), api: resp });
  return out;
}
