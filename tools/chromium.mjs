// Path to the newest headless Chromium in the Playwright cache, so the tools keep working
// after Playwright updates its browser build (the folder name carries the build number).
import { readdirSync } from 'node:fs';

const cache = `${process.env.HOME}/Library/Caches/ms-playwright`;
const dir = readdirSync(cache)
  .filter((d) => d.startsWith('chromium_headless_shell-'))
  .sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]))
  .pop();
if (!dir) throw new Error(`No chromium_headless_shell-* in ${cache}. Install one with: npx playwright install chromium-headless-shell`);

export const executablePath = `${cache}/${dir}/chrome-headless-shell-mac-arm64/chrome-headless-shell`;
