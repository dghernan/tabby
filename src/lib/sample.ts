// "Use a sample receipt" (dev/demo only). Same items as the prototype's loadDemo().
export const SAMPLE_ITEMS: [string, number][] = [
  ["Burrata", 1800],
  ["Calamari", 1700],
  ["Margherita pizza", 2100],
  ["Rigatoni", 2400],
  ["Steak frites", 3800],
  ["Caesar salad", 1600],
  ["Peroni", 900],
  ["Peroni", 900],
  ["House red (glass)", 1400],
  ["House red (glass)", 1400],
  ["House red (glass)", 1400],
  ["Prosecco (bottle)", 5800],
  ["Tiramisu", 1200],
];

export const showSample = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_SAMPLE === "1";
