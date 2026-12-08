import { describe, expect, it } from "vitest";
import { computeTotals, expandReceiptLines, formatMoney, plainAmount, toCents } from "./money";

describe("computeTotals", () => {
  it("splits a shared item evenly and adds proportional tax + tip", () => {
    const t = computeTotals({
      items: [
        { id: "a", priceCents: 1800, claimers: ["p", "g"] },
        { id: "b", priceCents: 2200, claimers: ["g"] },
      ],
      personIds: ["p", "g"],
      taxCents: 520, // 13% of 40.00
      tipCents: 720, // 18%
      payerId: "p",
    });
    expect(t.per.p.itemsCents).toBe(900);
    expect(t.per.g.itemsCents).toBe(3100);
    // p has 9/40 of items -> 9/40 * 12.40 = 2.79
    expect(t.per.p.totalCents).toBe(900 + 279);
    expect(t.per.g.totalCents).toBe(3100 + 961);
    expect(t.unclaimedCents).toBe(0);
    expect(t.chargedCents).toBe(5240);
  });

  it("bases extras on the full items subtotal while items are still unclaimed", () => {
    const t = computeTotals({
      items: [
        { id: "a", priceCents: 1000, claimers: ["g"] },
        { id: "b", priceCents: 1000, claimers: [] },
      ],
      personIds: ["p", "g"],
      taxCents: 200,
      tipCents: 0,
      payerId: "p",
    });
    expect(t.per.g.totalCents).toBe(1100);
    expect(t.unclaimedItemIds).toEqual(["b"]);
    expect(t.unclaimedCents).toBe(1000);
    expect(t.unclaimedTotalCents).toBe(1100); // $10 item + its $1 of tax
  });

  it("ignores claims from people who no longer exist", () => {
    const t = computeTotals({
      items: [{ id: "a", priceCents: 1000, claimers: ["gone", "g"] }],
      personIds: ["g"],
      taxCents: 0,
      tipCents: 0,
      payerId: null,
    });
    expect(t.per.g.totalCents).toBe(1000);
  });

  it("final totals always sum to the amount charged, to the cent", () => {
    let seed = 42;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let run = 0; run < 500; run++) {
      const people = Array.from({ length: 2 + Math.floor(rand() * 7) }, (_, i) => "p" + i);
      const items = Array.from({ length: 1 + Math.floor(rand() * 15) }, (_, i) => {
        const claimers = people.filter(() => rand() < 0.4);
        return { id: "i" + i, priceCents: 1 + Math.floor(rand() * 6000), claimers: claimers.length ? claimers : [people[0]] };
      });
      const sub = items.reduce((a, i) => a + i.priceCents, 0);
      const t = computeTotals({
        items,
        personIds: people,
        taxCents: Math.round(sub * 0.13),
        tipCents: Math.round(sub * (0.15 + rand() * 0.1)),
        payerId: people[0],
        final: true,
      });
      const sum = people.reduce((a, id) => a + t.per[id].totalCents, 0);
      expect(sum).toBe(t.chargedCents);
      for (const id of people) expect(t.per[id].itemsCents + t.per[id].extrasCents).toBe(t.per[id].totalCents);
    }
  });
});

describe("expandReceiptLines", () => {
  it("expands quantities into separately claimable units", () => {
    expect(expandReceiptLines([{ name: "Beer", qty: 3, unit_price: 9 }, { name: "Fries", qty: 1, unit_price: "6.50" }])).toEqual([
      { name: "Beer (1/3)", priceCents: 900 },
      { name: "Beer (2/3)", priceCents: 900 },
      { name: "Beer (3/3)", priceCents: 900 },
      { name: "Fries", priceCents: 650 },
    ]);
  });

  it("drops modifier marks from item names", () => {
    expect(expandReceiptLines([{ name: "+ add prosciutto", qty: 1, unit_price: 4 }, { name: "* Fries", unit_price: 6 }]).map((l) => l.name))
      .toEqual(["add prosciutto", "Fries"]);
  });

  it("skips lines without a usable price", () => {
    expect(expandReceiptLines([{ name: "??", unit_price: null }, { name: "x", unit_price: "abc" }])).toEqual([]);
  });
});

describe("formatting", () => {
  it("formats and parses cents", () => {
    expect(formatMoney(4323)).toBe("$43.23");
    expect(formatMoney(-500)).toBe("-$5.00");
    expect(formatMoney(5)).toBe("$0.05");
    expect(plainAmount(4323)).toBe("43.23");
    expect(toCents("$1,234.5")).toBe(123450);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents("")).toBeNull();
  });
});


describe("unclaimedTotalCents", () => {
  it("is what's left of the bill after everyone's shares (the landing page's corner bistro)", () => {
    // grace + cedrik share calamari, rebecca margherita, grace caesar, arman 2 IPAs, tiramisu unclaimed
    const t = computeTotals({
      items: [
        { id: "calamari", priceCents: 1600, claimers: ["grace", "cedrik"] },
        { id: "margherita", priceCents: 1900, claimers: ["rebecca"] },
        { id: "caesar", priceCents: 1400, claimers: ["grace"] },
        { id: "ipa", priceCents: 1800, claimers: ["arman"] },
        { id: "tiramisu", priceCents: 900, claimers: [] },
      ],
      personIds: ["grace", "cedrik", "rebecca", "arman"],
      taxCents: 988,
      tipCents: 1368,
      payerId: "grace",
    });
    expect(t.per.rebecca.totalCents).toBe(2489);
    expect(t.unclaimedCents).toBe(900);
    expect(t.unclaimedTotalCents).toBe(1179);
    const shares = Object.values(t.per).reduce((a, p) => a + p.totalCents, 0);
    expect(shares + t.unclaimedTotalCents).toBe(t.chargedCents);
  });

  it("is zero once everything is claimed", () => {
    const t = computeTotals({
      items: [{ id: "a", priceCents: 1000, claimers: ["g"] }],
      personIds: ["p", "g"],
      taxCents: 130,
      tipCents: 0,
      payerId: "p",
    });
    expect(t.unclaimedTotalCents).toBe(0);
  });
});
