// The bill's name as a tilted pink typewriter tag under the top bar (landing-page style).
export function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="kicker">{children}</p>;
}
