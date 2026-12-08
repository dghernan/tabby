import s from "./landing.module.css";

const STEPS = [
  { n: "01", title: "Snap the receipt", bg: "var(--pink)", tilt: "-1deg",
    text: "Whoever paid takes a photo. Tabby reads every line, plus tax and tip. Or type it in yourself." },
  { n: "02", title: "Share one link", bg: "var(--butter)", tilt: "0.8deg",
    text: "Drop it in the group chat. Friends open it in any browser and tap what they had. Shared plates split themselves." },
  { n: "03", title: "Get paid back", bg: "var(--mint)", tilt: "-0.6deg",
    text: "Everyone sees their exact total and sends it to you by Interac e-Transfer. You watch the checkmarks roll in." },
];

export function HowItWorks() {
  return (
    <section id="how" className={s.how}>
      <div className={`${s.wrap} ${s.howInner}`}>
        <h2 className={`${s.display} ${s.sectionTitle}`}>Three steps. Zero math at the table.</h2>
        <ol className={s.steps}>
          {STEPS.map((st) => (
            <li key={st.n} className={s.step} style={{ background: st.bg, transform: `rotate(${st.tilt})` }}>
              <span className={s.stepNum} aria-hidden="true">{st.n}</span>
              <h3 className={`${s.display} ${s.stepTitle}`}>{st.title}</h3>
              <p>{st.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
