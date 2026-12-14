import { test, expect } from "@playwright/test";

test("dashboard, filter, pencarian, pengurutan, pagination dan CSV", async ({
  page,
}, testInfo) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#country-count")).toHaveText("142");
  await expect(page.locator("#dashboard")).toHaveAttribute(
    "aria-busy",
    "false",
  );
  expect(
    await page.evaluate(() =>
      ["line-chart", "bar-chart", "pie-chart"].map(
        (id) => Chart.getChart(id)?.config.type,
      ),
    ),
  ).toEqual(["line", "bar", "pie"]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const id of ["line-chart", "bar-chart", "pie-chart"]) {
      Chart.getChart(id).resize();
      Chart.getChart(id).update("none");
    }
  });
  await page.screenshot({
    path: `screenshots/dashboard-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.locator("#continent").selectOption("Asia");
  await expect(page.locator("#country-count")).toHaveText("33");
  await page.locator("#year").selectOption("1952");
  await expect(page.locator("#life-change")).toHaveText("0,0 tahun");
  await expect(page.locator("#insight-title")).toHaveText(
    "Awal sebuah perjalanan.",
  );
  await page.locator("#search").fill("Indonesia");
  await expect(page.locator("#country-body tr")).toHaveCount(1);
  await expect(page.locator("#country-body")).toContainText("Indonesia");
  await expect(page.locator("#country-body")).toContainText("37,47 tahun");
  await page.locator("#search").fill("tidak-ada-negara");
  await expect(page.locator("#empty")).toBeVisible();
  await page.locator("#reset").click();
  await expect(page.locator("#search")).toHaveValue("");
  await page.locator('[data-sort="pop"]').click();
  await expect(page.locator("#country-body tr").first()).toContainText("China");
  await page.locator("#next").click();
  await expect(page.locator("#page-label")).toHaveText("2 / 18");
  await page.locator("#continent").selectOption("Oceania");
  await expect(page.locator("#country-count")).toHaveText("2");
  await expect(page.locator("#pie-legend li")).toHaveCount(2);
  await page.locator("#bar-metric").selectOption("gdpPercap");
  await expect(page.locator("#bar-title")).toHaveText(
    "2 negara: PDB per kapita tertinggi",
  );
  const download = page.waitForEvent("download");
  await page.locator("#download").click();
  expect((await download).suggestedFilename()).toBe(
    "atlas-kehidupan-2007-Oceania.csv",
  );
  await page.locator("#reset").click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("kegagalan dataset dan tombol coba lagi", async ({ page }) => {
  await page.route("**/data/gapminder.csv", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/");
  await expect(page.locator("#error")).toBeVisible();
  await expect(page.locator("#dashboard")).toBeHidden();
  await expect(page.locator("#download")).toBeDisabled();
  await page.unroute("**/data/gapminder.csv");
  await page.locator("#retry").click();
  await expect(page.locator("#country-count")).toHaveText("142");
  await expect(page.locator("#error")).toBeHidden();
});

test("tautan filter langsung dan viewport sempit", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/?year=1997&continent=Europe");
  await expect(page.locator("#country-count")).toHaveText("30");
  await expect(page.locator("#year")).toHaveValue("1997");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "screenshots/dashboard-360px.png",
    fullPage: true,
  });
});
