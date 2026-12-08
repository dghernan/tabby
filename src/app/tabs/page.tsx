"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { billTotals, lower } from "@/lib/claim";
import { api, ApiError, forgetBill, listSavedBills, useSavedBillIds } from "@/lib/client/session";
import { formatMoney } from "@/lib/money";
import type { BillView } from "@/lib/types";
import { SwipeToDelete } from "./SwipeToDelete";

type Entry = { bill: BillView; isHost: boolean; meId: string | null };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric" }).toLowerCase();

// Directory of every tab this device created or joined.
export default function YourTabs() {
  const ids = useSavedBillIds();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null); // the card swiped open

  useEffect(() => {
    if (ids === null) return;
    let alive = true;
    const saved = listSavedBills();
    const load = ids
      ? api<{ bills: BillView[] }>(null, "/api/bills/lookup", { json: { ids: saved.map((s) => s.id) } })
      : Promise.resolve({ bills: [] as BillView[] });
    load.then(
      ({ bills }) => {
        if (!alive) return;
        // Tabs that no longer exist (deleted elsewhere) drop off this device's list and count.
        if (saved.length <= 50) {
          const found = new Set(bills.map((b) => b.id));
          for (const s of saved) if (!found.has(s.id)) forgetBill(s.id);
        }
        const creds = new Map(saved.map((s) => [s.id, s.creds]));
        setEntries(
          bills
            .map((bill) => ({ bill, isHost: !!creds.get(bill.id)?.hostToken, meId: creds.get(bill.id)?.personId ?? null }))
            .sort((a, b) => b.bill.createdAt.localeCompare(a.bill.createdAt)),
        );
        setError("");
      },
      (e) => alive && setError(e instanceof Error ? e.message : "couldn't load your tabs."),
    );
    return () => {
      alive = false;
    };
  }, [ids]);

  async function deleteTab(bill: BillView) {
    const ok = window.confirm(
      `delete "${lower(bill.name)}"?\n\nit's removed for everyone, including anyone you shared the link with. this can't be undone.`,
    );
    if (!ok) return setOpenId(null);
    try {
      await api(bill.id, `/api/bills/${bill.id}`, { method: "DELETE" });
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) {
        setError(e instanceof Error ? e.message : "couldn't delete that tab. try again.");
        return;
      }
    }
    setError("");
    setEntries((list) => list?.filter((x) => x.bill.id !== bill.id) ?? null);
    forgetBill(bill.id);
  }

  const paid = entries?.filter((e) => e.isHost) ?? [];
  const joined = entries?.filter((e) => !e.isHost) ?? [];

  return (
    <main className="page">
      <AppHeader showTabs={false} />
      <h1>Your tabs</h1>
      <p className="sub">tabs you started or joined on this phone.</p>

      {error && <p className="warn" role="alert">{error}</p>}
      {!entries && !error && <p className="sub" aria-live="polite">loading…</p>}

      {entries && entries.length === 0 && (
        <div className="card butter">
          <h2>no tabs yet</h2>
          <p className="sub" style={{ margin: 0 }}>start one after dinner, or open a link someone sent you and join it.</p>
        </div>
      )}

      {paid.length > 0 && (
        <section aria-labelledby="paid-h">
          <h2 id="paid-h" className="section-h">you paid</h2>
          <ul className="tabs-list">{paid.map((e) => (
            <TabRow
              key={e.bill.id}
              {...e}
              swipe={{
                open: openId === e.bill.id,
                onOpenChange: (o) => setOpenId(o ? e.bill.id : null),
                onDelete: () => deleteTab(e.bill),
              }}
            />
          ))}</ul>
          <p className="swipe-hint">← swipe a tab you paid for to delete it</p>
        </section>
      )}
      {joined.length > 0 && (
        <section aria-labelledby="joined-h">
          <h2 id="joined-h" className="section-h">you&apos;re in</h2>
          <ul className="tabs-list">{joined.map((e) => <TabRow key={e.bill.id} {...e} />)}</ul>
        </section>
      )}

      <div className="act">
        <div>
          <Link href="/new" className="btn btn-dark btn-big">
            <span>+ new tabby</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

type Swipe = { open: boolean; onOpenChange: (open: boolean) => void; onDelete: () => void };

function TabRow({ bill, isHost, meId, swipe }: Entry & { swipe?: Swipe }) {
  const totals = billTotals(bill);
  const people = new Map(bill.people.map((p) => [p.id, p]));
  const me = meId ? people.get(meId) : undefined;
  const payer = people.get(bill.payerPersonId ?? "");
  let status: string;
  let amount: string | null = null;
  let tone = "";

  if (isHost) {
    const guests = bill.people.filter((p) => p.id !== bill.payerPersonId);
    const owed = guests.reduce((a, p) => a + (totals.per[p.id]?.totalCents ?? 0), 0);
    if (bill.stage === "setup") {
      status = "still setting up";
      tone = "tab-setup";
    } else if (bill.stage === "claim") {
      const settled = bill.people.filter((p) => p.done).length;
      status = totals.unclaimedCents
        ? `${formatMoney(totals.unclaimedCents)} unclaimed · ${settled} of ${bill.people.length} settled`
        : `all claimed · ${settled} of ${bill.people.length} settled`;
      amount = formatMoney(totals.chargedCents);
    } else {
      const got = guests.filter((p) => p.paid).reduce((a, p) => a + (totals.per[p.id]?.totalCents ?? 0), 0);
      status = got >= owed ? "final · everyone paid ✓" : `final · ${formatMoney(got)} of ${formatMoney(owed)} back`;
      tone = got >= owed ? "tab-done" : "";
      amount = formatMoney(owed);
    }
  } else {
    const t = me ? totals.per[me.id] : undefined;
    const to = lower(payer?.name ?? "the payer");
    if (bill.stage === "setup") status = `${to} is still setting up`;
    else if (!me) status = "not joined yet";
    else if (me.paid) {
      status = `${to} got it ✓`;
      tone = "tab-done";
    } else if (me.sent) status = `sent to ${to} ✓`;
    else if (me.done) {
      status = `you owe ${to}`;
      tone = "tab-owe";
    } else status = "still claiming";
    amount = t ? formatMoney(t.totalCents) : null;
  }

  const inner = (
    <>
      <span className="item-txt">
        <span className="item-nm">{lower(bill.name)}</span>
        <span className="item-who">
          {day(bill.createdAt)} · {status}
        </span>
      </span>
      {amount && <span className="item-price">{amount}</span>}
      <span aria-hidden="true" className="tab-arrow">→</span>
    </>
  );
  if (swipe) {
    return (
      <SwipeToDelete label={lower(bill.name)} className={tone} {...swipe}>
        <Link href={`/b/${bill.id}`} className="tab-link">{inner}</Link>
      </SwipeToDelete>
    );
  }
  return (
    <li>
      <Link href={`/b/${bill.id}`} className={"tab-row " + tone}>{inner}</Link>
    </li>
  );
}
