const BASE = 'http://localhost:8000';
export default async function run(page, ui) {
  const out = [];
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const snap = await ui.snapshot();
  await ui.fill(snap.match(/@(e\d+) textbox "Username"/)[1], 'finance');
  await ui.fill(snap.match(/@(e\d+) textbox "Password"/)[1], 'finance');
  await ui.click(snap.match(/@(e\d+) button "Sign In/)[1]);
  await page.waitForTimeout(2500);
  out.push({ url1: page.url() });

  // Intercept the redirect: install a history listener before navigating
  await page.evaluate(() => {
    window.__log = [];
    const push = (h) => () => window.__log.push(location.pathname);
    window.addEventListener('popstate', push());
    const origPush = history.pushState.bind(history);
    history.pushState = function (...args) {
      window.__log.push('pushState->' + args[2]);
      return origPush(...args);
    };
    const origReplace = history.replaceState.bind(history);
    history.replaceState = function (...args) {
      window.__log.push('replaceState->' + args[2]);
      return origReplace(...args);
    };
  });

  // navigate internally with SPA history (no full reload)
  await page.evaluate(() => {
    history.pushState({}, '', '/finance/fuel-records');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.waitForTimeout(2000);
  out.push({ url2: page.url(), log: await page.evaluate(() => window.__log) });
  out.push({ text: await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 250)) });
  return out;
}
