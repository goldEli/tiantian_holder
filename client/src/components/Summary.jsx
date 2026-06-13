import { fmtMoney } from "../utils";

const CARDS = [
  { label: "总资产", key: "total" },
  { label: "基金资产", key: "fund" },
  { label: "活期宝", key: "hqb" },
  { label: "投顾资产", key: "tg" },
  { label: "高端理财", key: "gdlc" },
  { label: "养老资产", key: "pension" },
  { label: "黄金资产", key: "gold" },
];

export default function Summary({ total }) {
  const t = total || {};
  return (
    <div className="summary">
      {CARDS.map(({ label, key }) => (
        <div className="card" key={key}>
          <div className="label">{label}</div>
          <div className={`value ${parseFloat(t[key]) === 0 ? "value-zero" : ""}`}>
            {fmtMoney(t[key])}
          </div>
        </div>
      ))}
    </div>
  );
}
