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
  out.push({ url1: page.url() });
  out.push({ ls: await page.evaluate(() => localStorage.getItem('auth_token')) });

  // full page reload to the fuel-records route
  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'domcontentloaded' });
  // monitor for the redirect with a MutationObserver on location
  out.push({ urlAtDomReady: page.url() });
  await page.waitForTimeout(500);
  out.push({ urlAt500: page.url() });
  await page.waitForTimeout(2000);
  out.push({ urlAt2500: page.url() });
  out.push({ localStorageUser: await page.evaluate(() => localStorage.getItem('user')) });
  out.push({ token: await page.evaluate(() => localStorage.getItem('auth_token')) });
  return out;
}
