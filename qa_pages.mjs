const BASE = 'http://localhost:8000';

const FLOWS = [
  // [user, pass, [paths to visit]]
  ['employee', 'employee', ['/dashboard', '/travel/my', '/my-trips', '/documents']],
  ['tl', 'tl', ['/dashboard', '/approvals', '/documents']],
  ['mc', 'mc', ['/dashboard', '/approvals', '/billing/approvals', '/documents']],
  ['cm', 'cm', ['/dashboard', '/approvals', '/documents']],
  ['gm', 'gm', ['/dashboard', '/gm/reports', '/billing/approvals', '/documents']],
  ['finance', 'finance', ['/dashboard', '/finance/fuel-records', '/billing/approvals', '/documents']],
  ['vehicle', 'vehicle', ['/dashboard', '/vehicle', '/vehicle-stats', '/billing/approvals']],
  ['admin', 'admin', ['/dashboard', '/admin/users', '/admin/config', '/admin/add-vehicle', '/gm/reports', '/vehicle']],
];

export default async function run(page, ui) {
  const results = [];
  page.on('pageerror', (e) => results.push({ pageerror: e.message }));
  const ONLY = process.env.QA_ONLY ? process.env.QA_ONLY.split(',') : null;
  const flows = ONLY ? FLOWS.filter((f) => ONLY.includes(f[0])) : FLOWS;
  for (const [user, pass, paths] of flows) {
    // login
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    let snap = await ui.snapshot();
    const uRef = snap.match(/@(e\d+) textbox "Username"/)?.[1];
    const pRef = snap.match(/@(e\d+) textbox "Password"/)?.[1];
    const bRef = snap.match(/@(e\d+) button "Sign In/)?.[1];
    if (uRef) {
      await ui.fill(uRef, user);
      await ui.fill(pRef, pass);
      await ui.click(bRef);
      await page.waitForTimeout(2500);
    }
    for (const path of paths) {
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(2000);
      const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 250));
      await page.screenshot({ path: `logs/pg-${user}${path.replace(/\//g, '_')}.png` });
      results.push({ user, path, ok: !text.includes('Loading...'), text });
    }
    // logout
    snap = await ui.snapshot();
    const logoutRef = snap.match(/@(e\d+) button "🚪 Logout"/)?.[1];
    if (logoutRef) { await ui.click(logoutRef); await page.waitForTimeout(1000); }
  }
  return results.filter((r) => r.pageerror || (r.text && (r.text.includes('error') || r.text.includes('Error') || r.text.includes('Not permitted') || r.text.includes('Failed'))));
}
