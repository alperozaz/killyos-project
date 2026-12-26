// node tools/shoot.cjs out.png W H page "js"
const { chromium } = require('playwright'); const [, , out, W, H, page, js] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|fonts/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600))); p.on('pageerror', e => console.log('PAGEERR', e.stack.slice(0, 700)));
  await p.goto('http://localhost:8123/' + page); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  const r = await p.evaluate(js); if (r !== undefined) console.log(JSON.stringify(r)); await p.screenshot({ path: out }); await b.close(); })();
