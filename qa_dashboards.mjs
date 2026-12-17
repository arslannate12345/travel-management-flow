const BASE = 'http://localhost:8000';

const ROLES = [
  ['employee', 'employee'],
  ['tl', 'tl'],
  ['mc', 'mc'],
  ['cm', 'cm'],
  ['gm', 'gm'],
  ['finance', 'finance'],
  ['vehicle', 'vehicle'],
  ['admin', 'admin'],
];

export default async function run(page, ui) {
  const results = [];
  for (const [user, pass] of ROLES) {
    await page.goto(BASE + '/dashboard', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    const snapBefore = await ui.snapshot();
    const logoutRef = snapBefore.match(/@(e\d+) button "🚪 Logout"/)?.[1];
    if (logoutRef) { await ui.click(logoutRef); await page.waitForTimeout(1500); }
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
    const snap = await ui.snapshot();
    const userRef = snap.match(/@(e\d+) textbox "Username"/)?.[1];
    const passRef = snap.match(/@(e\d+) textbox "Password"/)?.[1];
    const btnRef = snap.match(/@(e\d+) button "Sign In/)?.[1];
    if (!userRef || !passRef || !btnRef) {
      results.push({ user, error: 'missing refs', snap });
      continue;
    }
    await ui.fill(userRef, user);
    await ui.fill(passRef, pass);
    await ui.click(btnRef);
    await page.waitForTimeout(3000);
    const url = page.url();
    const text = await page.evaluate(() => document.body.innerText.slice(0, 400));
    await page.screenshot({ path: `logs/shot-${user}.png` });
    results.push({ user, url, excerpt: text });
  }
  return results;
}
