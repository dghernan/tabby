// Shapes shared by the API routes and the client.

export type Stage = "setup" | "claim" | "locked";
export type SetupStep = "name" | "receipt" | "review";

export type PersonView = {
  id: string;
  name: string;
  done: boolean;
  sent: boolean;
  paid: boolean;
  paidAmountCents: number | null;
  /** How many people this party is paying for ("grace + cedrik" = 2). */
  headcount: number;
};

export type ItemView = { id: string; name: string; priceCents: number; claimers: string[] };

/** Everything anyone with the link can see. Never includes token hashes. */
export type BillView = {
  id: string;
  name: string;
  payEmail: string;
  payerPersonId: string | null;
  /** How many people the payer said are in the group (null for older bills). */
  groupSize: number | null;
  stage: Stage;
  setupStep: SetupStep;
  /** Effective amounts. While setting up, a missing value is the default % of the items (see *IsDefault). */
  taxCents: number;
  tipCents: number;
  taxIsDefault: boolean;
  tipIsDefault: boolean;
  receiptSubtotalCents: number | null;
  /** Same-origin URL for the receipt photo, or null. Changes when a new photo is uploaded. */
  receiptUrl: string | null;
  createdAt: string; // ISO timestamp
  version: number;
  people: PersonView[];
  items: ItemView[];
};

export type CreateBillResponse = { id: string; hostToken: string; guestToken: string; personId: string };

export type JoinResponse = { personId: string; guestToken: string; bill: BillView };

export type ReceiptResponse = {
  bill: BillView;
  /** Number of items found, or null if the photo was stored but not read. */
  found: number | null;
  reason?: "unavailable" | "unreadable" | "rate_limited";
};

export const LIMITS = {
  billName: 60,
  personName: 120, // a whole party: "grace + cedrik + …"
  singleName: 30,
  email: 100,
  itemName: 60,
  maxItems: 200,
  maxPriceCents: 10_000_000,
  maxUploadBytes: 8 * 1024 * 1024,
  maxHeadcount: 50,
  maxGroupSize: 200,
} as const;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
