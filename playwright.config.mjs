import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ...(process.env.PLAYWRIGHT_SUMMARY_JSON ? [['json', { outputFile: process.env.PLAYWRIGHT_SUMMARY_JSON }]] : [])
  ],
  use: { baseURL: 'http://127.0.0.1:4173/poza-szumem/', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }
  ],
  webServer: { command: 'npm run serve', env: { SITE_DIR: '_site' }, url: 'http://127.0.0.1:4173/poza-szumem/', reuseExistingServer: !process.env.CI }
});
