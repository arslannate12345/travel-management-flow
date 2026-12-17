const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  let snap = await ui.snapshot();
  const uRef = snap.match(/@(e\d+) textbox "Username"/)?.[1];
  const pRef = snap.match(/@(e\d+) textbox "Password"/)?.[1];
  const bRef = snap.match(/@(e\d+) button "Sign In/)?.[1];
  await ui.fill(uRef, 'employee');
  await ui.fill(pRef, 'employee');
  await ui.click(bRef);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });

  // deep reload to a protected route
  await page.goto(BASE + '/documents', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ deepReloadUrl: page.url() });
  out.push({ text: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)) });
  await page.screenshot({ path: 'logs/verify-after-fix.png' });
  return out;
}
