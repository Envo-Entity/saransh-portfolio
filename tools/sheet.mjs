// Contact sheet from a folder of screenshots.
//   node tools/sheet.mjs <dir> [cols=6] [prefix]
// Writes <dir>/sheet[-prefix].png
import { chromium } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';

const [dir, colsArg = '6', prefix = ''] = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => f.endsWith('.png') && !f.startsWith('sheet') && f.startsWith(prefix)).sort();
const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell`,
});
const page = await browser.newPage({ viewport: { width: 1600, height: 400 } });
await page.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(${colsArg},1fr);gap:4px">${
  files.map((f) => `<div style="color:#fff;font:11px monospace"><img style="width:100%;display:block" src="data:image/png;base64,${readFileSync(`${dir}/${f}`).toString('base64')}">${f}</div>`).join('')}</body>`);
await page.screenshot({ path: `${dir}/sheet${prefix ? `-${prefix}` : ''}.png`, fullPage: true });
await browser.close();
console.log(`${dir}/sheet${prefix ? `-${prefix}` : ''}.png (${files.length} frames)`);
