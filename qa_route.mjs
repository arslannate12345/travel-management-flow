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
  out.push({ afterLogin: page.url() });

  // click the sidebar link instead of direct navigation
  snap = await ui.snapshot();
  const fuelRef = snap.match(/@(e\d+) link "⛽ Fuel Records"/)?.[1];
  if (fuelRef) {
    await ui.click(fuelRef);
    await page.waitForTimeout(2000);
    out.push({ afterClick: page.url() });
    const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300));
    await page.screenshot({ path: 'logs/chk-fuel-click.png' });
    out.push({ text });
  } else {
    out.push({ noFuelLink: snap });
  }
  // direct goto
  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ afterGoto: page.url() });
  out.push({ text2: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)) });
  await page.screenshot({ path: 'logs/chk-fuel-goto.png' });
  return out;
}
