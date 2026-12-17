const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  let snap = await ui.snapshot();
  const uRef = snap.match(/@(e\d+) textbox "Username"/)?.[1];
  const pRef = snap.match(/@(e\d+) textbox "Password"/)?.[1];
  const bRef = snap.match(/@(e\d+) button "Sign In/)?.[1];
  await ui.fill(uRef, 'finance');
  await ui.fill(pRef, 'finance');
  await ui.click(bRef);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });
  out.push({ lsUser: await page.evaluate(() => localStorage.getItem('user')) });

  // full reload of protected route
  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.push({ url: page.url() });
  out.push({ role: await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('user') || '{}').role; } catch (e) { return 'ERR ' + e.message; } }) });
  return out;
}
