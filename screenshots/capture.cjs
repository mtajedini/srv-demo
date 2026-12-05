// Capture full-page screenshots of the running srv-demo app using system Chrome
const { chromium } = require("playwright-core");
const path = require("path");

const EXE = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = "C:/Users/user/srv-demo/screenshots";

(async () => {
  const browser = await chromium.launch({
    executablePath: EXE,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  // login
  await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', "manager@demo.io");
  await page.fill('input[type="password"]', "demo12345");
  await page.click('button:has-text("Continue")');
  await page.waitForURL("**/dashboard", { timeout: 10000 });
  await page.waitForTimeout(1200);

  await page.screenshot({ path: path.join(OUT, "dashboard.png"), fullPage: true });
  console.log("dashboard captured");

  await page.goto("http://localhost:5173/requests", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT, "requests-list.png"), fullPage: true });
  console.log("requests list captured");

  await page.goto("http://localhost:5173/requests/cd6022a5-54d3-415a-bca1-c21fe7b608c4", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT, "request-detail.png"), fullPage: true });
  console.log("detail captured");

  // new request page + admin (manager role gate)
  await page.goto("http://localhost:5173/new", { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(800);
  const url1 = page.url();
  await page.screenshot({ path: path.join(OUT, "new-request.png"), fullPage: true });
  console.log("new-request captured at", url1);

  await browser.close();
  console.log("ALL DONE");
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
