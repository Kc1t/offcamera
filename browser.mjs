import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const { ProgramFiles, 'ProgramFiles(x86)': ProgramFiles86, LOCALAPPDATA } = process.env;
const SYSTEM_BROWSERS = {
  darwin: ['', homedir()].flatMap(place => [
    place + '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    place + '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ]),
  win32: [ProgramFiles, ProgramFiles86, LOCALAPPDATA].filter(Boolean).flatMap(dir => [
    join(dir, 'Google/Chrome/Application/chrome.exe'), join(dir, 'Microsoft/Edge/Application/msedge.exe'),
  ]),
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'],
};

// Order: the user's choice, Playwright's Chromium, then an installed Chrome or Edge.
export function findBrowser(exists = existsSync) {
  const chosen = process.env.CHROMIUM_EXECUTABLE_PATH || process.env.CHROMIUM;
  if (chosen) return chosen;
  return [chromium.executablePath(), ...(SYSTEM_BROWSERS[process.platform] ?? [])].find(p => p && exists(p));
}
