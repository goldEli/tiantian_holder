export const STATES = [
  { id: "active", label: "进行中", planStates: 0 },
  { id: "paused", label: "暂停", planStates: 1 },
  { id: "terminated", label: "终止", planStates: 2 },
];

const EMPTY_TOTALS = { count: 0, consecutiveDays: 0, monthlyAmount: "0" };

function mapPlan(p) {
  return {
    bizName: p.bizName ?? "",
    planId: p.planId,
    productCode: p.productCode,
    productName: p.productName ?? "",
    amount: p.amount ?? "",
    amountMin: p.amountMin != null && p.amountMin !== "null" ? p.amountMin : null,
    amountMax: p.amountMax != null && p.amountMax !== "null" ? p.amountMax : null,
    successTimes: p.successTimes ?? 0,
    cumulativeAmount: p.cumulativeAmount ?? "",
    periodType: p.periodType ?? "",
    nextDeductDate: p.nextDeductDate ?? "",
    planType: p.planType ?? "",
    profit: p.profit ?? null,
    profitRate: p.profitRate ?? null,
    strategyName: p.strategyName ?? "",
    bankInfo: p.bankInfo ?? "",
    createTime: p.createTime ?? null,
    tag: p.tag ?? null,
  };
}

export async function fetchRationPlans(runTtskill, { bizType = 0, states = STATES, onState } = {}) {
  const byState = {};
  let totals = EMPTY_TOTALS;
  for (const s of states) {
    if (onState) onState(s);
    const body = JSON.stringify({ body: { bizType, planStates: s.planStates } });
    const result = await runTtskill("RATION_PLAN", "plan_list", body);
    if (result?.success === false) {
      throw new Error(result.firstError || "定投查询失败");
    }
    if (!result?.plan_list_result && result?.firstError) {
      throw new Error(result.firstError);
    }
    const r = result?.plan_list_result;
    const plans = (r?.plans || [])
      .filter((p) => p && p.planId && p.productCode)
      .map(mapPlan);
    byState[s.id] = plans;
    if (s.id === "active") {
      totals = {
        count: r?.count ?? plans.length,
        consecutiveDays: r?.consecutiveDays ?? 0,
        monthlyAmount: r?.monthlyAmount ?? "0",
      };
    }
  }
  return { byState, totals };
}
