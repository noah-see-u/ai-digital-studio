const assert = require("node:assert/strict");
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || "playwright");
const path = require("node:path");

const root = process.env.STUDIO_URL || "http://127.0.0.1:8765/";
const routes = ["cha", "sushi", "coffee"];
const previews = path.join(__dirname, "..", "previews");

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.STUDIO_CHROME || undefined
  });
  console.log(`Chromium ${browser.version()}`);
  try {
    for (const size of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }, { width: 320, height: 750 }]) {
      const mobile = size.width < 761;
      const page = await browser.newPage({viewport: size, isMobile: mobile, hasTouch: mobile});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
      });
      const checkLayout = async (slug) => {
        await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
        const fits = await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth);
        assert(fits, `Horizontal overflow on ${slug} at ${size.width}px`);
        assert.deepEqual(errors, []);
        if (size.width !== 320) {
          await page.screenshot({path: path.join(previews, `${slug}-${size.width}.png`), fullPage:true});
        }
      };

      await page.goto(root);
      await checkLayout("portfolio");
      assert.equal(await page.locator(".header .brand").textContent(), "Home");
      assert.equal(await page.locator(".header .brand").getAttribute("aria-current"), "page");
      assert.equal(await page.locator(".project a").count(), 3);
      const model = page.locator('[data-menu-model]:visible');
      const next = page.locator('[data-menu-next]');
      const previous = page.locator('[data-menu-prev]');
      const position = page.locator('[data-menu-position]');
      const stage = page.locator('[data-menu-stage]');
      const finishTurn = () => page.locator(".turn-sheet").waitFor({state: "hidden"});
      const jade = page.locator("[data-jade-surface]");
      await page.waitForFunction(() => document.querySelector("[data-jade-surface]").dataset.loadedThrough === "60");
      await next.press("Enter");
      await page.waitForFunction(() => document.querySelector("[data-jade-surface]").dataset.frame === "24");
      await jade.scrollIntoViewIfNeeded();
      const jadeBox = await jade.boundingBox();
      const start = {
        x: Math.round(jadeBox.x + jadeBox.width * .75),
        y: Math.round(jadeBox.y + jadeBox.height * .52),
      };
      const end = {x: start.x - Math.round(jadeBox.width * .24), y: start.y};
      if (mobile) {
        const connection = await page.context().newCDPSession(page);
        await connection.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [start]});
        await connection.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [end]});
        await page.waitForFunction(() => Number(document.querySelector("[data-jade-surface]").dataset.frame) > 24);
        await connection.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
        await connection.detach();
      } else {
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.mouse.move(end.x, end.y, {steps: 6});
        await page.waitForFunction(() => Number(document.querySelector("[data-jade-surface]").dataset.frame) > 24);
        await page.mouse.up();
      }
      assert.equal(await position.textContent(), "2 / 2");
      assert(await model.locator('[data-book-spread]:visible li').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 18));
      await previous.press("Enter");
      await previous.press("Enter");
      assert.equal(await position.textContent(), "Cover");
      for (const slug of routes) {
        await page.locator(`[data-menu-choice="${slug}"]`).click();
        assert.equal(await model.getAttribute("data-menu-model"), slug);
        assert.equal(await position.textContent(), "Cover");
        assert(await previous.isDisabled());
        await next.press("Enter");
        assert.equal(await position.textContent(), "1 / 2");
        assert.equal(await model.locator("[data-book-spread]:visible li").count(), 4);
        for (const price of await model.locator("[data-book-spread]:visible strong").allTextContents()) {
          assert.match(price, /^A\$\d+\.\d{2}$/);
        }
        await finishTurn();
        await next.press("Space");
        assert.equal(await position.textContent(), "2 / 2");
        assert(await next.isDisabled());
        assert.equal(await model.locator("[data-book-spread]:visible li").count(), 2);
        await finishTurn();
        await previous.press("Enter");
        await finishTurn();
        await previous.press("Enter");
        await finishTurn();
        assert.equal(await position.textContent(), "Cover");
      }
      await stage.scrollIntoViewIfNeeded();
      const box = await stage.boundingBox();
      const x = Math.round(box.x + box.width * .72);
      const y = Math.round(box.y + box.height * .48);
      if (mobile) {
        const client = await page.context().newCDPSession(page);
        await client.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x, y}]});
        await client.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [{x: x - 110, y}]});
        await client.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
        await client.detach();
      } else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - 110, y, {steps: 5});
        await page.mouse.up();
      }
      assert.equal(await position.textContent(), "1 / 2");
      await next.press("Enter");
      await page.waitForFunction(() => document.querySelector("[data-menu-position]").textContent === "2 / 2");
      await finishTurn();
      assert.equal(await page.locator(".studio img").count(), 1);

      for (const slug of routes) {
        await page.locator(`.project-${slug} a`).click();
        assert(page.url().endsWith(`/${slug}/index.html`));
        await checkLayout(slug);
        assert.match(await page.locator(".demo-bar a").textContent(), /^Home/);
        for (const price of await page.locator("[data-category] strong, .restaurant-preview strong").allTextContents()) {
          assert.match(price, /^A\$\d+\.\d{2}$/);
        }
        assert(await page.locator("#visit dl").isVisible());
        assert.match(await page.locator(".sample-email").textContent(), /\.example$/);
        const nav = page.locator("#navigation");
        const toggle = page.locator(".nav-toggle");
        if (mobile) {
          assert(await nav.isHidden());
          await toggle.focus();
          await page.keyboard.press("Enter");
          assert.equal(await toggle.getAttribute("aria-expanded"), "true");
          await page.keyboard.press("Tab");
          assert(await nav.locator('a[href="#menu"]').evaluate(el => el === document.activeElement));
          await page.keyboard.press("Escape");
          assert(await nav.isHidden());
          assert(await toggle.evaluate(el => el === document.activeElement));
          await toggle.click();
        } else {
          assert(await toggle.isHidden());
          assert(await nav.isVisible());
        }
        await nav.locator('a[href="#menu"]').click();
        assert(page.url().endsWith("#menu"));
        if (mobile) {
          assert(await nav.isHidden());
          assert(await page.locator("#menu").evaluate(el => el === document.activeElement));
        }
        const filters = page.locator("[data-filter]");
        assert.equal(await filters.count(), 4);
        assert.equal(await page.locator("[data-category]:visible").count(), 6);
        for (let i=0; i<3; i++) {
          const button = filters.locator(`xpath=self::button[@data-filter="${i}"]`);
          await button.click();
          assert.equal(await button.getAttribute("aria-pressed"), "true");
          assert.equal(await page.locator('[data-filter][aria-pressed="true"]').count(), 1);
          assert.equal(await page.locator(`[data-category="${i}"]:visible`).count(), 2);
          assert.equal(await page.locator("[data-category]:visible").count(), 2);
          assert.match(await page.locator("[data-menu-status]").textContent(), /^2 /);
        }
        await page.locator('[data-filter="all"]').click();
        assert.equal(await page.locator("[data-category]:visible").count(), 6);
        if (slug === "cha") assert(await page.locator('[lang="zh-Hant"]').count() > 30);

        const requests = [];
        const trackRequest = request => requests.push(request.url());
        page.on("request", trackRequest);
        const date = page.locator("#date");
        const submit = page.locator('button[type="submit"]');
        await submit.click();
        assert(await page.locator(".form-result").isHidden());
        await date.fill("2000-01-01");
        assert(await date.evaluate(el => el.validity.rangeUnderflow));
        await date.fill(await date.getAttribute("min"));
        const time = page.locator("#time");
        await time.selectOption({index: 1});
        await page.locator("#guests").selectOption("3");
        await submit.click();
        assert.match(await page.locator(".form-result").textContent(), /3 guests.*Nothing was sent or booked/);
        await page.locator("#guests").selectOption("2");
        assert(await page.locator(".form-result").isHidden());
        assert.deepEqual(requests, []);
        assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0,0,""]);
        page.off("request", trackRequest);
        await page.locator(".footer a").click();
        assert.match(await page.title(), /Hospitality Website Portfolio/);
      }
      assert.deepEqual(errors, []);
      console.log(`PASS: ${size.width} × ${size.height}, all four pages`);
      await page.close();
    }
    const offline = await browser.newPage({javaScriptEnabled: false, viewport: {width: 390, height: 844}});
    await offline.goto(root);
    assert(await offline.locator('[data-menu-model="cha"]').isVisible());
    assert(await offline.locator('[data-menu-toolbar]').isHidden());
    for (const slug of routes) {
      await offline.goto(new URL(`${slug}/index.html`, root).href);
      assert(await offline.locator("#navigation").isVisible());
      assert.equal(await offline.locator("[data-category]:visible").count(), 6);
      assert(await offline.locator('button[type="submit"]').isDisabled());
    }
    console.log("PASS: JavaScript-off menu, navigation and inactive enquiry controls");
  } finally {
    await browser.close();
  }
}
run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
