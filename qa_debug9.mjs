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
  await page.reload({ waitUntil: 'domcontentloaded' });
  // Poll for redirect as soon as possible
  let first = null;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(50);
    const p = await page.evaluate(() => location.pathname);
    if (first === null) first = p;
    if (p !== '/documents') { out.push({ firstSeen: first, redirectedAt: p, ms: (i + 1) * 50 }); break; }
  }
  if (out.length === 0) out.push({ stayed: first });
  return out;
}
