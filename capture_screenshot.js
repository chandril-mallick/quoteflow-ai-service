const puppeteer = require('puppeteer');
const path = require('path');

async function captureScreenshot() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  // Set viewport to a good size for a screenshot
  await page.setViewport({ width: 1280, height: 1024 });

  console.log('Navigating to Swagger UI...');
  await page.goto('http://localhost:3000/api-docs', { waitUntil: 'networkidle0' });

  // Wait an extra second for any animations or rendering to finish
  await new Promise(resolve => setTimeout(resolve, 1000));

  const destPath = '/Users/chandrilmallick/.gemini/antigravity-ide/brain/e2cc8a67-dda7-4e73-ade1-cbda39fbb78a/swagger_api_real.png';
  console.log(`Saving screenshot to ${destPath}`);
  
  await page.screenshot({ path: destPath, fullPage: true });

  await browser.close();
  console.log('Screenshot saved successfully.');
}

captureScreenshot().catch(console.error);
