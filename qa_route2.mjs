const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  // login as finance
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'finance');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'finance');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForTimeout(2500);
  out.push({ lsUser: await page.evaluate(() => localStorage.getItem('user')) });
  // fresh full reload directly to the fuel-records route
  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  out.push({ url: page.url() });
  out.push({ text: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)) });
  // also try vehicle page for comparison
  await page.goto(BASE + '/documents', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  out.push({ docsUrl: page.url() });
  await page.screenshot({ path: 'logs/chk-reload.png' });
  return out;
}
