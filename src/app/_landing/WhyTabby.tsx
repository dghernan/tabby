import type { ReactNode } from "react";
import s from "./landing.module.css";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1B1A17" strokeWidth="1.8"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const FEATURES = [
  { title: "No sign-ups for guests",
    text: "A link opens straight to the receipt. Nobody downloads anything at the table.",
    icon: <><path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1" /><path d="M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1" /></> },
  { title: "Tax and tip, in proportion",
    text: "Order more, chip in more. Nobody subsidizes the steak.",
    icon: <><path d="M4 20 20 4" /><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /></> },
  { title: "Shared plates, sorted",
    text: "Two people tap the nachos? Each pays half. Four people? A quarter.",
    icon: <><circle cx="12" cy="12" r="8" /><path d="M12 4v16M4 12h16" /></> },
  { title: "Built for e-Transfer",
    text: "No Venmo required. Friends pay you straight from their own bank.",
    icon: <><path d="M3 12h14" /><path d="m13 7 5 5-5 5" /><path d="M21 5v14" /></> },
];

export function WhyTabby() {
  return (
    <section id="why" className={`${s.wrap} ${s.why}`}>
      <h2 className={`${s.display} ${s.sectionTitle} ${s.whyTitle}`}>Fair to the salad people. Easy on the payer.</h2>
      <ul className={s.features}>
        {FEATURES.map((f) => (
          <li key={f.title} className={s.feature}>
            <Icon>{f.icon}</Icon>
            <h3 className={`${s.display} ${s.featureTitle}`}>{f.title}</h3>
            <p>{f.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
