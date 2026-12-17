const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  let snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'finance');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'finance');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });

  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ deepReloadUrl: page.url() });
  out.push({ text: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 150)) });
  await page.screenshot({ path: 'logs/verify-fuel-records.png' });
  return out;
}
