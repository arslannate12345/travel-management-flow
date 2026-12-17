const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  let snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'admin');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'admin');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 15000 });
  await page.waitForTimeout(2000);
  out.push({ dashboard: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)) });
  await page.screenshot({ path: 'logs/gui-dashboard.png' });

  // GM reports (heatmap + geo)
  await page.goto(BASE + '/gm/reports', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  const gmText = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400));
  out.push({ gm: gmText });
  out.push({ hasHeatmap: gmText.includes('HeatMap'), hasGeo: gmText.includes('Geographic') });
  await page.screenshot({ path: 'logs/gui-gmreports.png', fullPage: true });

  // Vehicle stats
  await page.goto(BASE + '/vehicle-stats', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ vstats: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 250)) });
  await page.screenshot({ path: 'logs/gui-vehiclestats.png', fullPage: true });

  // Add vehicle form
  await page.goto(BASE + '/admin/add-vehicle', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const avText = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
  out.push({ cpacField: avText.includes('CPAC Approval Copy') });
  await page.screenshot({ path: 'logs/gui-addvehicle.png', fullPage: true });

  // Fuel records
  await page.goto(BASE + '/finance/fuel-records', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ fuel: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)) });
  await page.screenshot({ path: 'logs/gui-fuel.png' });

  return out;
}
