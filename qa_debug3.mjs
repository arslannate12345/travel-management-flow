const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'finance');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'finance');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForTimeout(2500);
  out.push({ lsUserBefore: await page.evaluate(() => localStorage.getItem('user')) });

  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ url: page.url() });
  out.push({ lsUserAfter: await page.evaluate(() => localStorage.getItem('user')) });
  out.push({ parsedRole: await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('user') || '{}').role; } catch (e) { return 'parse-error: ' + e.message; } }) });
  return out;
}
