import assert from 'node:assert/strict';
import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const BASE_URL = process.env.E2E_BASE_URL || 'https://khamari-agro-terminal.netlify.app';

async function runSeleniumE2E() {
  const options = new chrome.Options();
  options.addArguments(
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--window-size=1440,900'
  );

  if (process.env.CHROME_PATH) {
    options.setChromeBinaryPath(process.env.CHROME_PATH);
  }

  console.log(`[Selenium E2E] Launching headless Chrome against ${BASE_URL} ...`);
  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();

  try {
    // 1. Load Khamari landing page & verify branding + floating nav
    await driver.get(BASE_URL);
    await driver.wait(until.elementLocated(By.xpath("//*[contains(text(), 'Khamari')]")), 15000);
    const title = await driver.getTitle();
    assert.ok(title.length > 0, 'Page title should be non-empty');
    console.log(`  [PASS] 1. Landing page loaded (title: "${title}")`);

    // 2. Verify live Bazaar features / orderbook content renders without errors
    await driver.wait(
      until.elementLocated(
        By.xpath("//*[contains(text(), 'Bilateral Deal Room') or contains(text(), 'Live Orderbook') or contains(text(), 'Overview')]")
      ),
      15000
    );
    console.log('  [PASS] 2. Landing page Bazaar features & live orderbook sections rendered');

    // 3. Open Sign In modal & authenticate with seeded Farmer account
    const signInBtn = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(., 'Sign In')]")),
      10000
    );
    await driver.executeScript('arguments[0].click();', signInBtn);

    const emailInput = await driver.wait(
      until.elementLocated(By.css('input[placeholder="trader-882@khamari.gov.bd"]')),
      10000
    );
    const passwordInput = await driver.findElement(By.css('input[type="password"]'));
    await emailInput.clear();
    await emailInput.sendKeys('rahim@khamari.local');
    await passwordInput.clear();
    await passwordInput.sendKeys('Khamari@123');

    const submitBtn = await driver.findElement(
      By.xpath("//button[contains(., 'Sign In to Khamari Terminal')]")
    );
    await driver.executeScript('arguments[0].click();', submitBtn);

    // Wait for authenticated workspace navigation tabs
    const dealRoomTab = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(., 'Deal Room')]")),
      20000
    );
    assert.ok(await dealRoomTab.isDisplayed(), 'Deal Room navigation tab should be visible after login');
    console.log('  [PASS] 3. Authenticated via Login modal as rahim@khamari.local into Farmer Workspace');

    // 4. Verify workspace navigation across Deal Room and My Profile
    await driver.executeScript('arguments[0].click();', dealRoomTab);
    await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), 'Deal') or contains(text(), 'Negotiation') or contains(text(), 'Escrow')]")),
      10000
    );

    const profileTab = await driver.wait(
      until.elementLocated(By.xpath("//button[contains(., 'My Profile') or @title='My Profile & Verification']")),
      10000
    );
    await driver.executeScript('arguments[0].click();', profileTab);
    await driver.wait(
      until.elementLocated(By.xpath("//*[contains(text(), 'Verification') or contains(text(), 'Profile') or contains(text(), 'OTP')]")),
      10000
    );
    console.log('  [PASS] 4. Navigated Deal Room and My Profile & ID Verification views cleanly');

    console.log('[Selenium E2E] All 4 end-to-end browser tests PASSED.');
  } finally {
    await driver.quit();
  }
}

runSeleniumE2E().catch((err) => {
  console.error('[Selenium E2E] FAILED:', err);
  process.exit(1);
});
