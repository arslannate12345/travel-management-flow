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

  // Use Ctrl+Shift+R style hard reload via CDP? Use page.reload after URL change via history:
  await page.evaluate(() => { history.pushState({}, '', '/documents'); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ url: page.url(), path: await page.evaluate(() => location.pathname) });
  return out;
}
