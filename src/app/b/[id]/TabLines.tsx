import { splitWith } from "@/lib/claim";
import { formatMoney, shareCents, type PersonTotal } from "@/lib/money";
import type { BillView, PersonView } from "@/lib/types";

/** One person's items (with "split w/" tags), then tax + tip, and optionally the total. */
export function TabLines({
  bill,
  people,
  meId,
  total,
  showTotal,
}: {
  bill: BillView;
  people: Map<string, PersonView>;
  meId: string;
  total: PersonTotal;
  showTotal?: boolean;
}) {
  const mine = bill.items.filter((i) => i.claimers.includes(meId));
  return (
    <div className="tab-lines">
      {mine.map((i) => (
        <div className="tab-line" key={i.id}>
          <span className="tab-item">
            <b>{i.name.toLowerCase()}</b>
            {i.claimers.length > 1 && <span className="tag">split w/ {splitWith(i, people, meId)}</span>}
          </span>
          <b className="price">{formatMoney(shareCents(i.priceCents, i.claimers.length))}</b>
        </div>
      ))}
      <div className="tab-line muted dashed">
        <span>tax + tip</span>
        <span className="price">{formatMoney(total.extrasCents)}</span>
      </div>
      {showTotal && (
        <div className="tab-line">
          <b>total</b>
          <b className="price">{formatMoney(total.totalCents)}</b>
        </div>
      )}
    </div>
  );
}
