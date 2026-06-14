import { test, expect } from "@playwright/test";

test.describe("天天基金持仓 E2E", () => {
  test("初始状态显示尚未同步", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /天天基金/ })).toBeVisible();
    await expect(page.getByText("尚未同步")).toBeVisible();
    await expect(page.getByRole("button", { name: /同步数据/ })).toBeEnabled();
  });

  test("同步流程：进度更新、表格渲染、再次刷新使用缓存", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /同步数据/ }).click();

    await expect(page.getByText("同步完成")).toBeVisible({ timeout: 15_000 });

    await expect(page.getByText("12,345.67")).toBeVisible();
    await expect(page.getByText("测试基金A")).toBeVisible();
    await expect(page.getByText("测试基金B")).toBeVisible();
    await expect(page.getByText("余额宝")).toBeVisible();

    await expect(page.locator(".badge").first()).toContainText("4 只");

    await page.reload();
    await expect(page.getByText(/上次同步:/)).toBeVisible();
    await expect(page.getByText("测试基金A")).toBeVisible();
  });

  test("基金表格搜索过滤", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /同步数据/ }).click();
    await expect(page.getByText("同步完成")).toBeVisible({ timeout: 15_000 });

    const searchBox = page.getByPlaceholder("搜索基金...");
    await searchBox.first().fill("基金A");
    await expect(page.getByText("测试基金A")).toBeVisible();
    await expect(page.getByText("测试基金B")).toHaveCount(0);
  });

  test("排名格式正确：rank/sc", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /同步数据/ }).click();
    await expect(page.getByText("同步完成")).toBeVisible({ timeout: 15_000 });

    await expect(page.getByText("10/100")).toBeVisible();
    await expect(page.getByText("30/100")).toBeVisible();
  });

  test("近1月排名按百分比升序排序", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /同步数据/ }).click();
    await expect(page.getByText("同步完成")).toBeVisible({ timeout: 15_000 });

    const readFundRanks = async () =>
      page.evaluate(() => {
        const grids = Array.from(document.querySelectorAll(".gridjs"));
        const fundGrid = grids[0];
        return Array.from(
          fundGrid.querySelectorAll("tbody tr td:nth-child(6)"),
        ).map((e) => e.textContent.trim());
      });

    expect(await readFundRanks()).toEqual(["50/100", "10/100", "30/100", "--"]);

    await page
      .locator(".gridjs")
      .first()
      .locator('button[aria-label^="Sort column"]')
      .nth(5)
      .click();

    await expect.poll(readFundRanks, { timeout: 5000 }).toEqual(["10/100", "30/100", "50/100", "--"]);
  });

  test("主题切换：跟随系统 → 浅色 → 深色 → 跟随系统", async ({ page }) => {
    await page.goto("/");
    const btn = page.getByRole("button", { name: "切换主题" });
    await expect(btn).toContainText("跟随系统");
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);

    await btn.click();
    await expect(btn).toContainText("浅色");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await btn.click();
    await expect(btn).toContainText("深色");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await expect(page.getByRole("button", { name: "切换主题" })).toContainText("深色");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: "切换主题" }).click();
    await expect(page.getByRole("button", { name: "切换主题" })).toContainText("跟随系统");
  });
});
