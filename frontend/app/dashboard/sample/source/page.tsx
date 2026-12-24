import { SampleRecord } from "@/app/sample-record";
import { requirePage } from "@/lib/server-access";
import portfolio from "@/lib/samples/portfolio.json";

export const metadata = {title:"Portfolio source record | Trade Analysis"};

export default async function PortfolioSource() {
  const access = await requirePage("/dashboard","/dashboard/sample/source");
  const position = portfolio.positions[0];
  return <SampleRecord access={access} parent="/dashboard/sample" back="Back to sample portfolio"
    title="Portfolio source record" data={portfolio}
    summary="Illustrative USD snapshot from 19 November 2026. The holding has no recorded market price. A null value means the amount is unknown."
    measures={[["Cash balance","USD " + Number(portfolio.cash_balance).toLocaleString("en-US",{minimumFractionDigits:2})],
      [position.symbol + " shares",position.quantity]]}/>;
}
