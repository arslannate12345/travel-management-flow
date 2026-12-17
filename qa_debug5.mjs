const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  const errors = [];
  const failed = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('requestfailed', (r) => failed.push(r.url() + ' ' + (r.failure()?.errorText || '')));
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.url() + ' -> ' + r.status()); });

  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  let snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'employee');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'employee');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForFunction(() => location.pathname === '/dashboard', { timeout: 10000 });

  // deep reload of /documents (allowed for employee)
  await page.goto(BASE + '/documents', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  out.push({ deepUrl: page.url() });

  // now click the sidebar Documents link
  snap = await ui.snapshot();
  const docsRef = snap.match(/@(e\d+) link "📄 Documents"/)?.[1];
  if (docsRef) {
    await ui.click(docsRef);
    await page.waitForTimeout(2000);
    out.push({ clickUrl: page.url() });
  }
  out.push({ errors, failed });
  return out;
}
