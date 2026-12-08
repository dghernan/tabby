import Link from "next/link";
import s from "./landing.module.css";

export function FinalCTA() {
  return (
    <section id="start" className={s.start}>
      <div className={`${s.wrap} ${s.startCard}`}>
        <h2 className={`${s.display} ${s.startTitle}`}>Next dinner, let Tabby do the math.</h2>
        <p className={s.startText}>It&apos;s free to create a tab, and always free for your friends. Start one in under a minute.</p>
        <Link href="/new" className={`${s.btn} ${s.btnXl}`}>Start a tab — it&apos;s free</Link>
      </div>
    </section>
  );
}
