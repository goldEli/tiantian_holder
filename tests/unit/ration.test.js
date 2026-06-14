import { describe, it, expect, vi } from "vitest";
import { fetchRationPlans, STATES } from "../../src/ration.js";

function makeRunner({ byState = {}, totals = {} } = {}) {
  return vi.fn(async (skillId, action, bodyStr) => {
    expect(skillId).toBe("RATION_PLAN");
    expect(action).toBe("plan_list");
    const parsed = JSON.parse(bodyStr);
    expect(parsed).toHaveProperty("body");
    const planStates = parsed.body.planStates;
    const stateId = STATES.find((s) => s.planStates === planStates)?.id;
    const plans = byState[stateId] ?? [];
    return {
      success: true,
      action: "plan_list",
      plan_list_result: plans === null ? null : {
        count: totals[stateId]?.count ?? plans.length,
        consecutiveDays: totals[stateId]?.consecutiveDays ?? 0,
        monthlyAmount: totals[stateId]?.monthlyAmount ?? "0",
        plans,
      },
    };
  });
}

describe("fetchRationPlans", () => {
  it("queries the 3 plan states with correct body wrapper and bizType", async () => {
    const runner = makeRunner();
    await fetchRationPlans(runner);
    const bodies = runner.mock.calls.map((c) => JSON.parse(c[2]).body);
    expect(bodies).toEqual([
      { bizType: 0, planStates: 0 },
      { bizType: 0, planStates: 1 },
      { bizType: 0, planStates: 2 },
    ]);
  });

  it("maps plan fields including planId/productCode/amounts/profit", async () => {
    const samplePlan = {
      bizName: "基金定投",
      planId: "abc123",
      productCode: "001",
      productName: "测试基金",
      amount: "500",
      amountMin: null,
      amountMax: null,
      successTimes: 12,
      cumulativeAmount: "6000",
      periodType: "每月",
      nextDeductDate: "2026-07-01",
      planType: "普通定投",
      profit: "120.5",
      profitRate: "2.01",
      strategyName: "",
      bankInfo: "招商银行(0001)",
      createTime: "2025-01-01",
    };
    const runner = makeRunner({ byState: { active: [samplePlan] } });
    const { byState } = await fetchRationPlans(runner);
    expect(byState.active).toHaveLength(1);
    expect(byState.active[0]).toMatchObject({
      bizName: "基金定投",
      planId: "abc123",
      productCode: "001",
      productName: "测试基金",
      amount: "500",
      amountMin: null,
      amountMax: null,
      successTimes: 12,
      cumulativeAmount: "6000",
      periodType: "每月",
      nextDeductDate: "2026-07-01",
      planType: "普通定投",
      profit: "120.5",
      profitRate: "2.01",
      bankInfo: "招商银行(0001)",
    });
  });

  it("captures totals from the active state", async () => {
    const runner = makeRunner({
      byState: { active: [{ planId: "p1", productCode: "001", productName: "A", bizName: "基金定投" }] },
      totals: { active: { count: 1, consecutiveDays: 30, monthlyAmount: "500" } },
    });
    const { totals } = await fetchRationPlans(runner);
    expect(totals).toEqual({ count: 1, consecutiveDays: 30, monthlyAmount: "500" });
  });

  it("throws when plan_list_result is null and firstError exists", async () => {
    const runner = vi.fn(async () => ({
      success: true,
      action: "plan_list",
      firstError: "请重新登录",
      plan_list_result: null,
    }));
    await expect(fetchRationPlans(runner)).rejects.toThrow("请重新登录");
  });

  it("throws when success is false with firstError", async () => {
    const runner = vi.fn(async () => ({
      success: false,
      action: "plan_list",
      firstError: "查询失败",
      plan_list_result: null,
    }));
    await expect(fetchRationPlans(runner)).rejects.toThrow("查询失败");
  });

  it("treats null plan_list_result without firstError as empty list", async () => {
    const runner = vi.fn(async () => ({
      success: true,
      action: "plan_list",
      plan_list_result: null,
    }));
    const { byState, totals } = await fetchRationPlans(runner);
    expect(byState.active).toEqual([]);
    expect(totals).toEqual({ count: 0, consecutiveDays: 0, monthlyAmount: "0" });
  });

  it("invokes onState callback per state", async () => {
    const runner = makeRunner();
    const seen = [];
    await fetchRationPlans(runner, { onState: (s) => seen.push(s.id) });
    expect(seen).toEqual(["active", "paused", "terminated"]);
  });

  it("filters out plans missing planId or productCode", async () => {
    const runner = makeRunner({
      byState: {
        active: [
          { planId: "ok", productCode: "001", productName: "A", bizName: "基金定投" },
          { planId: "", productCode: "002", productName: "B", bizName: "基金定投" },
          { productCode: "003", productName: "C", bizName: "基金定投" },
        ],
      },
    });
    const { byState } = await fetchRationPlans(runner);
    expect(byState.active).toHaveLength(1);
    expect(byState.active[0].planId).toBe("ok");
  });
});
