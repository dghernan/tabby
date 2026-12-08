import Link from "next/link";
import s from "./landing.module.css";

// An example receipt, as guests see it while claiming. Rebecca's share is her $19 plus her
// proportional part of tax and tip (19/76 of 23.56 = 5.89).
const ITEMS = [
  { name: "Calamari", who: "Grace + Cedrik", bg: "var(--mint)", price: "16.00" },
  { name: "Margherita", who: "Rebecca", bg: "var(--butter)", price: "19.00" },
  { name: "Caesar salad", who: "Grace", bg: "var(--lavender)", price: "14.00" },
  { name: "2× IPA", who: "Arman", bg: "var(--sky)", price: "18.00" },
  { name: "Tiramisu", who: null, bg: null, price: "9.00" },
];

function ReceiptCard() {
  return (
    <div className={s.receiptWrap}>
      <div className={s.receipt}>
        <div className={s.venue}>THE CORNER BISTRO</div>
        <div className={s.table}>Table 6 · 4 guests</div>
        {ITEMS.map((it) => (
          <div key={it.name} className={s.line}>
            <span>{it.name}</span>
            <span className={s.spacer} />
            {it.who ? (
              <span className={s.tag} style={{ background: it.bg! }}>{it.who}</span>
            ) : (
              <span className={s.tagOpen}>tap to claim</span>
            )}
            <span>{it.price}</span>
          </div>
        ))}
        <div className={s.totals}>
          <div className={s.totalRow}><span>Subtotal</span><span>76.00</span></div>
          <div className={s.totalRow}><span>Tax 13%</span><span>9.88</span></div>
          <div className={s.totalRow}><span>Tip 18%</span><span>13.68</span></div>
          <div className={`${s.totalRow} ${s.grandTotal}`}><span>Total</span><span>99.56</span></div>
        </div>
      </div>
      <p className={s.shareNote}>Rebecca&apos;s share: $24.89<br />tax + tip included</p>
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className={`${s.wrap} ${s.hero}`}>
      <div className={s.heroText}>
        <p className={s.kicker}>Issue no. 1 · The dinner bill</p>
        <h1 className={`${s.display} ${s.heroTitle}`}>Everyone pays for what they ordered.</h1>
        <p className={s.heroLead}>Snap the receipt. Share the link. Get paid back.</p>
        <div className={s.heroActions}>
          <Link href="/new" className={`${s.btn} ${s.btnLg}`}>Start a tab — it&apos;s free</Link>
          <a href="#how" className={s.textLink}>See how it works</a>
        </div>
      </div>
      <ReceiptCard />
    </section>
  );
}
