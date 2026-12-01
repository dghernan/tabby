-- Tabby schema (Postgres / Neon). Money is integer cents. Tokens are stored as SHA-256 hashes.
-- Safe to re-run: `npm run db:migrate`.

CREATE TABLE IF NOT EXISTS bills (
  id                     text PRIMARY KEY,          -- long random id, used in the share link
  name                   text NOT NULL DEFAULT '',
  payer_person_id        text,
  pay_email              text NOT NULL DEFAULT '',
  stage                  text NOT NULL DEFAULT 'setup' CHECK (stage IN ('setup', 'claim', 'locked')),
  setup_step             text NOT NULL DEFAULT 'name' CHECK (setup_step IN ('name', 'receipt', 'review')),
  tax_cents              integer CHECK (tax_cents >= 0),  -- null = default 13% HST of items until the tab opens
  tip_cents              integer CHECK (tip_cents >= 0),  -- null = default 18% tip of items until the tab opens
  receipt_subtotal_cents integer,
  receipt_image_url      text,
  host_token_hash        text NOT NULL,
  version                integer NOT NULL DEFAULT 1,  -- bumped on every change; clients poll for it
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

-- Upgrades for databases created before tax/tip became nullable.
ALTER TABLE bills ALTER COLUMN tax_cents DROP NOT NULL;
ALTER TABLE bills ALTER COLUMN tax_cents DROP DEFAULT;
ALTER TABLE bills ALTER COLUMN tip_cents DROP NOT NULL;
ALTER TABLE bills ALTER COLUMN tip_cents DROP DEFAULT;

CREATE TABLE IF NOT EXISTS people (
  id                text PRIMARY KEY,
  bill_id           text NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  name              text NOT NULL,
  guest_token_hash  text NOT NULL,
  done              boolean NOT NULL DEFAULT false,   -- settled up: claims frozen
  sent              boolean NOT NULL DEFAULT false,   -- guest says they sent the e-Transfer
  paid              boolean NOT NULL DEFAULT false,   -- payer marked it received
  paid_amount_cents integer,                          -- amount they paid, kept across a reopen
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS people_bill_idx ON people(bill_id);
CREATE UNIQUE INDEX IF NOT EXISTS people_bill_name_idx ON people(bill_id, lower(name));

-- A guest can open the bill on more than one device ("already joined? tap your name"),
-- so each device gets its own token for the same person.
CREATE TABLE IF NOT EXISTS person_tokens (
  token_hash text PRIMARY KEY,
  person_id  text NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Tokens now live in person_tokens; this column is kept only for older rows.
ALTER TABLE people ALTER COLUMN guest_token_hash DROP NOT NULL;

CREATE TABLE IF NOT EXISTS items (
  id          text PRIMARY KEY,
  bill_id     text NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  name        text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  sort_order  integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS items_bill_idx ON items(bill_id, sort_order);

CREATE TABLE IF NOT EXISTS claims (
  item_id   text NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  person_id text NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, person_id)
);
CREATE INDEX IF NOT EXISTS claims_person_idx ON claims(person_id);

-- Simple fixed-window rate limit for receipt parsing (per bill and per IP).
CREATE TABLE IF NOT EXISTS rate_limits (
  key          text PRIMARY KEY,
  window_start timestamptz NOT NULL,
  count        integer NOT NULL
);

-- Parties: a person row can pay for several people ("grace + cedrik" = 2).
-- The payer states the group size so everyone can see how many people are accounted for.
ALTER TABLE bills ADD COLUMN IF NOT EXISTS group_size integer CHECK (group_size BETWEEN 1 AND 200);
ALTER TABLE people ADD COLUMN IF NOT EXISTS headcount integer NOT NULL DEFAULT 1 CHECK (headcount BETWEEN 1 AND 50);
