import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright-core";
import { serve } from "./serve";

const server = serve(0);
try {
  await once(server, "listening");
  const origin =
    process.env.PERFORMANCE_URL ||
    "http://127.0.0.1:" + (server.address() as AddressInfo).port;
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const language of ["ru", "en"]) {
      const prefix = language === "en" ? "en/" : "";
      const url = new URL(
        prefix || "./",
        new URL(origin.endsWith("/") ? origin : origin + "/"),
      );
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        // The URL must win even when the browser prefers the other language.
        locale: language === "ru" ? "en-US" : "ru-RU",
        serviceWorkers: "block",
      });
      try {
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const cdp = await context.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Network.emulateNetworkConditions", {
          offline: false,
          latency: 150,
          downloadThroughput: 200_000,
          uploadThroughput: 75_000,
        });
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        assert.equal((await page.goto(url.href))?.status(), 200);
        assert.equal(page.url(), url.href);
        assert.equal(await page.locator("html").getAttribute("lang"), language);
        await page.waitForFunction(
          () =>
            performance.getEntriesByName("first-contentful-paint").length > 0,
        );
        const timing = await page.evaluate(() => ({
          firstContentfulPaintMs: Math.round(
            performance.getEntriesByName("first-contentful-paint")[0].startTime,
          ),
          loadMs: Math.round(
            (
              performance.getEntriesByType(
                "navigation",
              )[0] as PerformanceNavigationTiming
            ).loadEventEnd,
          ),
        }));
        console.log(language, timing);

        // Hold the portrait until after navigation to verify text and menu independence from images.
        let releaseImage!: () => void;
        const held = new Promise<void>((resolve) => {
          releaseImage = resolve;
        });
        const portrait = page.locator("img.portrait");
        const source = await portrait.getAttribute("src");
        assert(source);
        const imageURL = new URL(source, url).href;
        await page.route(imageURL, async (route) => {
          await held;
          await route.continue().catch(() => undefined); // Navigation may have cancelled the request.
        });
        try {
          const imageRequested = page.waitForRequest(imageURL);
          await page.goto(url.href, { waitUntil: "domcontentloaded" });
          await imageRequested;
          assert.equal(
            await portrait.evaluate(
              (img) => (img as HTMLImageElement).complete,
            ),
            false,
          );
          await page.locator("h1").waitFor({ state: "visible" });
          await page
            .locator(".profile-description p")
            .first()
            .waitFor({ state: "visible" });
          await page.locator(".preferences-toggle").click();
          const olympiadsLink = page.locator(
            '.menu-compact a[href*="olympiads.html"]',
          );
          await olympiadsLink.click();
          await page.waitForURL(new URL("olympiads.html", url).href);
          assert.equal(
            await page.locator("h1").innerText(),
            language === "ru" ? "Олимпиады" : "Competitions",
          );
          assert.deepEqual(errors, []);
          console.log(
            language,
            "Text and mobile navigation work while the portrait is pending",
          );
        } finally {
          releaseImage();
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
