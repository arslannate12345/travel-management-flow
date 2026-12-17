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
  out.push({ localStorage: await page.evaluate(() => ({ t: !!localStorage.getItem('auth_token'), u: !!localStorage.getItem('user') })) });

  await page.evaluate(() => { history.pushState({}, '', '/documents'); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  // Sample location over time to see when the redirect happens
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(300);
    out.push({ t: (i + 1) * 300, path: await page.evaluate(() => location.pathname) });
  }
  return out;
}
