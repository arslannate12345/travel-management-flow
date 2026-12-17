const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  let snap = await ui.snapshot();
  const uRef = snap.match(/@(e\d+) textbox "Username"/)?.[1];
  const pRef = snap.match(/@(e\d+) textbox "Password"/)?.[1];
  const bRef = snap.match(/@(e\d+) button "Sign In/)?.[1];
  await ui.fill(uRef, 'finance');
  await ui.fill(pRef, 'finance');
  await ui.click(bRef);
  await page.waitForTimeout(2500);
  for (const path of ['/finance/fuel-records', '/billing/approvals', '/documents']) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300));
    await page.screenshot({ path: `logs/chk-finance${path.replace(/\//g, '_')}.png` });
    out.push({ path, text });
  }
  return out;
}
