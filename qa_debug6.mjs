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

  // instrument: catch all state transitions
  await page.evaluate(() => {
    window.__ev = [];
    const orig = history.replaceState.bind(history);
    history.replaceState = function (...a) { window.__ev.push('replace ' + a[2]); return orig(...a); };
    const orig2 = history.pushState.bind(history);
    history.pushState = function (...a) { window.__ev.push('push ' + a[2]); return orig2(...a); };
  });

  await page.goto(BASE + '/documents', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  out.push({ url: page.url() });
  // history instrumentation is gone after reload; instead check if user state was loaded
  out.push({ rendered: await page.evaluate(() => document.querySelector('.layout') ? 'LAYOUT' : 'NO LAYOUT') });
  return out;
}
