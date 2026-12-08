"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { Kicker } from "@/components/Kicker";
import { ReceiptOverlay } from "@/components/Receipt";
import { billTotals, initials, lower, settledClaimers, whoLine } from "@/lib/claim";
import { api, saveCreds } from "@/lib/client/session";
import { formatMoney } from "@/lib/money";
import { peopleLabel } from "@/lib/party";
import type { BillView, ItemView, PersonView } from "@/lib/types";
import { ConfirmSheet } from "./ConfirmSheet";
import { InviteCard } from "./InviteCard";
import { PartySheet } from "./PartySheet";
import { PeopleLine } from "./PeopleLine";
import { JoinCard } from "./JoinCard";
import { SettledScreen } from "./SettledScreen";
import { TabLines } from "./TabLines";

type Mutate = (request: () => Promise<BillView>, optimistic?: (b: BillView) => BillView) => Promise<BillView>;

export function ClaimScreen({
  bill,
  meId,
  isHost,
  setBill,
  mutate,
}: {
  bill: BillView;
  meId: string | null;
  isHost: boolean;
  setBill: (b: BillView) => void;
  mutate: Mutate;
}) {
  const people = useMemo(() => new Map(bill.people.map((p) => [p.id, p])), [bill.people]);
  const totals = useMemo(() => billTotals(bill), [bill]);
  const me = meId ? people.get(meId) ?? null : null;
  const payer = people.get(bill.payerPersonId ?? "");
  const isPayer = !!me && me.id === bill.payerPersonId;
  const open = bill.stage === "claim";

  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  }, []);
  const [sheet, setSheet] = useState(false);
  const [settling, setSettling] = useState(false);
  const [sheetErr, setSheetErr] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const closeSheet = useCallback(() => setSheet(false), [setSheet]);
  const [partySheet, setPartySheet] = useState(false);
  const closePartySheet = useCallback(() => setPartySheet(false), [setPartySheet]);
  const closeReceipt = useCallback(() => setShowReceipt(false), [setShowReceipt]);
  // Settled guests: the read-only whole tab instead of their share, and the one-time settle-up animation.
  const [viewAll, setViewAll] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const endCelebration = useCallback(() => setCelebrate(false), []);
  const showView = (all: boolean) => {
    setViewAll(all);
    window.scrollTo({ top: 0 });
  };

  const patchMe = (json: object) =>
    mutate(() => api<BillView>(bill.id, `/api/bills/${bill.id}/me`, { method: "PATCH", json }));

  async function toggle(item: ItemView) {
    if (!me || me.done || !open) return;
    const mine = item.claimers.includes(me.id);
    if (!mine) {
      const settled = settledClaimers(item, people, me.id);
      if (settled.length) {
        flash(`${item.name} was already settled by ${settled.join(", ")}. Ask them to tap 'Edit my items' to share it.`);
        return;
      }
    }
    try {
      await mutate(
        () => api<BillView>(bill.id, `/api/bills/${bill.id}/claims`, { json: { itemId: item.id, claimed: !mine } }),
        (b) => ({
          ...b,
          items: b.items.map((i) =>
            i.id === item.id ? { ...i, claimers: mine ? i.claimers.filter((c) => c !== me.id) : [...i.claimers, me.id] } : i,
          ),
        }),
      );
    } catch (e) {
      flash(e instanceof Error ? e.message : "couldn't save that. try again.");
    }
  }

  async function settle() {
    setSettling(true);
    setSheetErr("");
    try {
      await patchMe({ done: true });
      setSheet(false);
      setViewAll(false);
      setCelebrate(true);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setSheetErr(e instanceof Error ? e.message : "couldn't settle up. try again.");
    }
    setSettling(false);
  }

  const unclaimedCount = totals.unclaimedItemIds.length;
  const settledCount = bill.people.filter((p) => p.done).length;
  // A settled guest sees their share, or the whole tab read-only ("see the whole tab").
  const viewing = !!me && me.done && !isPayer;
  const editMine = async () => {
    await patchMe({ done: false });
    setViewAll(false);
  };

  if (viewing && !viewAll) {
    return (
      <SettledScreen
        bill={bill}
        people={people}
        me={me}
        total={totals.per[me.id]}
        wholeTabLine={
          unclaimedCount
            ? `${unclaimedCount} item${unclaimedCount === 1 ? "" : "s"} · ${formatMoney(totals.unclaimedTotalCents)} outstanding`
            : `all claimed · ${settledCount} of ${bill.people.length} settled up`
        }
        celebrate={celebrate}
        onCelebrated={endCelebration}
        onViewAll={() => showView(true)}
        onEdit={editMine}
        onSent={async (sent) => void (await patchMe({ sent }))}
      />
    );
  }

  const myItems = me ? bill.items.filter((i) => i.claimers.includes(me.id)) : [];
  const myTotal = me ? totals.per[me.id] : null;
  const hereCount = bill.people.reduce((a, p) => a + p.headcount, 0);
  const missing = bill.groupSize ? bill.groupSize - hereCount : 0;
  const peopleLine = bill.groupSize
    ? hereCount > bill.groupSize
      ? `${hereCount} people here (group of ${bill.groupSize})`
      : `${hereCount} of ${bill.groupSize} people here`
    : peopleLabel(hereCount) + " here";
  const setGroupSize = (groupSize: number) =>
    mutate(() => api<BillView>(bill.id, `/api/bills/${bill.id}`, { method: "PATCH", json: { groupSize } }));
  const setMyParty = async (names: string[]) => {
    await mutate(() => api<BillView>(bill.id, `/api/bills/${bill.id}/me`, { method: "PATCH", json: { names } }));
  };
  const pct = totals.itemsTotalCents ? Math.min(100, (totals.claimedCents / totals.itemsTotalCents) * 100) : 0;

  return (
    <>
      {viewing ? (
        <>
          <h1 style={{ marginTop: 6 }}>{bill.name.charAt(0).toUpperCase() + bill.name.slice(1)}</h1>
          <p className="ctx">{lower(payer?.name ?? "someone")} paid</p>
        </>
      ) : (
        <>
          <Kicker>{bill.name}</Kicker>
          <h1>Claim your items</h1>
          <p className="ctx">{lower(payer?.name ?? "someone")} paid</p>
        </>
      )}
      {bill.stage === "locked" && <p className="sub">the bill is final. these totals won&apos;t change.</p>}

      {isHost && open && <InviteCard bill={bill} />}
      {!me && <JoinCard bill={bill} setBill={setBill} />}

      <div className="sum">
        <div className="sum-card">
          <span className="small">bill total</span>
          <span className="big-money">{formatMoney(totals.chargedCents)}</span>
          <span className="small">incl. tax & tip</span>
        </div>
        <div className={"sum-card " + (totals.unclaimedCents > 0 ? "sum-un" : "sum-ok")}>
          <span className="small">unclaimed</span>
          <span className="big-money">{formatMoney(totals.unclaimedCents)}</span>
          <span className="small">
            {unclaimedCount ? `${unclaimedCount} item${unclaimedCount === 1 ? "" : "s"} left, before tax & tip` : "✓ all claimed"}
          </span>
        </div>
      </div>
      <div className="progress">
        <div className="bar" role="progressbar" aria-label="items claimed" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${pct}%` }} />
        </div>
        <span>{Math.round(pct)}% claimed</span>
      </div>
      <PeopleLine
        text={`${peopleLine} · ${settledCount} of ${bill.people.length} settled up`}
        groupSize={bill.groupSize}
        canEdit={isHost && bill.stage !== "locked"}
        onSave={setGroupSize}
      />
      <div className="items-head">
        <b>{bill.items.length} item{bill.items.length === 1 ? "" : "s"}</b>
        {bill.receiptUrl && (
          <button className="lnk lnk-inline" onClick={() => setShowReceipt(true)}>🧾 view receipt</button>
        )}
      </div>

      <ul className="items" aria-label="items on the bill">
        {bill.items.map((item) => {
          const mine = !!me && item.claimers.includes(me.id);
          const n = item.claimers.length;
          const firstOther = item.claimers.find((c) => c !== me?.id);
          const who = whoLine(item, people, me?.id ?? null);
          return (
            <li key={item.id}>
              <button
                className={"item " + (mine ? "item-mine" : n ? "item-theirs" : "item-open")}
                aria-pressed={me ? mine : undefined}
                aria-label={`${item.name}, ${formatMoney(item.priceCents)}, ${who}`}
                disabled={!me || me.done || !open}
                onClick={() => toggle(item)}
              >
                <span className="item-txt">
                  <span className="item-nm">{lower(item.name)}</span>
                  <span className="item-who">{who}</span>
                </span>
                <span className="item-price">{formatMoney(item.priceCents)}</span>
                {mine ? (
                  <span className="badge badge-mine"><CheckIcon /></span>
                ) : n ? (
                  <span className="badge badge-av">{initials(people.get(firstOther!)?.name ?? "?")}</span>
                ) : me?.done || !open ? (
                  // read-only (settled up, or the bill is final): nothing to tap, so no "+"; keep the space
                  <span className="badge" aria-hidden="true" />
                ) : (
                  <span className="badge badge-open"><PlusIcon /></span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="card">
        <h2>the table</h2>
        {isHost && missing > 0 && (
          <p className="small" style={{ margin: "-4px 0 6px" }}>{peopleLabel(missing)} still to join</p>
        )}
        {bill.people.map((p: PersonView) => {
          const hasItems = bill.items.some((i) => i.claimers.includes(p.id));
          return (
            <details className="ppl-d" key={p.id}>
              <summary className="ppl">
                <span>
                  {lower(p.name)}
                  {p.headcount > 1 && <span className="party-n">{p.headcount}</span>}
                  {p.id === me?.id && <span className="small"> (you)</span>}
                </span>
                <span className="small">
                  {p.id === bill.payerPersonId ? "paid the bill" : p.done ? (p.sent ? "✓ sent" : "✓ settled up") : "claiming…"}
                </span>
                <span className="price">{formatMoney(totals.per[p.id]?.totalCents ?? 0)}</span>
                <span className="chev" aria-hidden="true" />
              </summary>
              <div className="ppl-items">
                {hasItems ? (
                  <TabLines bill={bill} people={people} meId={p.id} total={totals.per[p.id]} showTotal />
                ) : (
                  <p className="small" style={{ margin: 0 }}>nothing claimed yet</p>
                )}
              </div>
            </details>
          );
        })}
        {me && !isHost && (
          <button className="lnk" onClick={() => saveCreds(bill.id, { personId: undefined, guestToken: undefined })}>
            not {lower(me.name)}? switch
          </button>
        )}
      </div>

      {isHost && open && (
        <button
          className="lnk"
          onClick={async () => {
            if (!window.confirm("edit the items? the bill is hidden from everyone until you open it again. claims on items you keep stay put.")) return;
            try {
              await mutate(() => api<BillView>(bill.id, `/api/bills/${bill.id}`, { method: "PATCH", json: { stage: "setup" } }));
            } catch (e) {
              flash(e instanceof Error ? e.message : "something went wrong.");
            }
          }}
        >
          ← back to edit the items
        </button>
      )}

      {toast && <div className="toast" role="alert">{toast}</div>}

      {viewing && myTotal && (
        <div className="act">
          <div className="act-stack">
            <div className="card settled-bar">
              <span>✓ settled up · <b>{formatMoney(myTotal.totalCents)}</b></span>
              <button className="btn-sm" onClick={() => showView(false)}>← my share</button>
            </div>
            {open && (
              <button className="lnk" onClick={() => editMine().catch((e) => flash(e.message))}>edit my items</button>
            )}
          </div>
        </div>
      )}

      {me && myTotal && open && !viewing && (
        <div className="act">
          <div>
            {!me.done && (
              <p className="claiming-for">
                claiming for <b>{lower(me.name)}</b> ·{" "}
                <button className="lnk lnk-inline" onClick={() => setPartySheet(true)}>
                  {me.headcount > 1 ? "change" : "+ add someone"}
                </button>
              </p>
            )}
            {me.done ? (
              <div className="card" style={{ margin: 0 }}>
                <div className="row between">
                  <span>✓ settled up · your share <b>{formatMoney(myTotal.totalCents)}</b></span>
                  <button className="btn-sm" onClick={() => patchMe({ done: false }).catch((e) => flash(e.message))}>edit my items</button>
                </div>
              </div>
            ) : myItems.length ? (
              <button
                className="btn-acc btn-big"
                aria-label={`review and settle up, ${myItems.length} item${myItems.length === 1 ? "" : "s"}, ${formatMoney(myTotal.totalCents)}`}
                onClick={() => { setSheetErr(""); setSheet(true); }}
              >
                <span>review & settle up</span>
                <span>{formatMoney(myTotal.totalCents)} →</span>
              </button>
            ) : (
              <button className="btn-acc btn-big" disabled>
                <span>tap what you had above</span>
              </button>
            )}
          </div>
        </div>
      )}

      {partySheet && me && (
        <PartySheet name={me.name} addLine={me.headcount === 1} onSave={setMyParty} onClose={closePartySheet} />
      )}
      {sheet && me && myTotal && (
        <ConfirmSheet
          bill={bill}
          people={people}
          meId={me.id}
          total={myTotal}
          busy={settling}
          error={sheetErr}
          onSettle={settle}
          onClose={closeSheet}
        />
      )}
      {showReceipt && bill.receiptUrl && <ReceiptOverlay url={bill.receiptUrl} onClose={closeReceipt} />}
    </>
  );
}
