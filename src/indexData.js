const INDEX_CODES = [
  { code: "1.000001", name: "上证指数", group: "A股" },
  { code: "0.399001", name: "深证成指", group: "A股" },
  { code: "0.399006", name: "创业板指", group: "A股" },
  { code: "1.000688", name: "科创50", group: "A股" },
  { code: "0.399005", name: "中小100", group: "A股" },
  { code: "1.000300", name: "沪深300", group: "A股" },
  { code: "100.HSI", name: "恒生指数", group: "亚洲" },
  { code: "100.N225", name: "日经225", group: "亚洲" },
  { code: "100.KS11", name: "韩国KOSPI", group: "亚洲" },
  { code: "100.TWII", name: "台湾加权", group: "亚洲" },
  { code: "100.DJIA", name: "道琼斯", group: "美股" },
  { code: "100.SPX", name: "标普500", group: "美股" },
  { code: "100.NDX", name: "纳斯达克", group: "美股" },
];

const EASTMONEY_QUOTE_URL =
  "https://push2delay.eastmoney.com/api/qt/ulist.np/get?fltt=2&fields=f2,f3,f4,f12,f14&secids=";

const EASTMONEY_HEADERS = {
  Accept: "application/json, text/plain, */*",
  Referer: "https://quote.eastmoney.com/",
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
};

export async function fetchMarketIndices({ fetchFn = fetch } = {}) {
  const secids = INDEX_CODES.map((i) => i.code).join(",");
  const url = EASTMONEY_QUOTE_URL + secids;

  const res = await fetchFn(url, { headers: EASTMONEY_HEADERS });
  if (!res.ok) throw new Error(`指数接口请求失败: ${res.status}`);
  const json = await res.json();

  const items = (json?.data?.diff || []).map((d) => ({
    code: String(d.f12),
    name: String(d.f14),
    price: d.f2,
    changePct: d.f3,
    change: d.f4,
  }));

  const byGroup = {};
  for (const def of INDEX_CODES) {
    const found = items.find((it) => it.code === def.code.split(".")[1]);
    const entry = found || { code: def.code.split(".")[1], name: def.name, price: null, changePct: null, change: null };
    if (!byGroup[def.group]) byGroup[def.group] = [];
    byGroup[def.group].push({ ...entry, name: def.name });
  }

  return { groups: Object.entries(byGroup).map(([name, indices]) => ({ name, indices })) };
}
