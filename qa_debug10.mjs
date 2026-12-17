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
  out.push({ atCommit: await page.evaluate(() => location.pathname).catch(() => 'nav') });
  await page.waitForTimeout(100);
  out.push({ at100: await page.evaluate(() => location.pathname).catch(() => 'nav') });
  return out;
}
