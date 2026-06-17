export default function FundCodeLink({ code }) {
  if (!code) return <span className="font-mono text-xs text-muted-foreground">--</span>;
  return (
    <a
      className="font-mono text-xs text-primary underline-offset-2 hover:underline"
      href={`https://fund.eastmoney.com/${code}.html`}
      target="_blank"
      rel="noreferrer"
    >
      {code}
    </a>
  );
}
