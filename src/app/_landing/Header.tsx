import Link from "next/link";
import s from "./landing.module.css";

export function Header() {
  return (
    <header className={`${s.wrap} ${s.header}`}>
      <a href="#top" aria-label="Tabby home" className={s.logo}>
        <span className={s.logoTab} aria-hidden="true" />
        <span className={s.logoBody} aria-hidden="true">
          <span className={s.logoWord}>tabby</span>
          <span className={s.logoRule} />
          <span className={s.logoDollar}>$</span>
        </span>
      </a>
      <nav aria-label="Main" className={s.nav}>
        <a className={s.navLink} href="#how">How it works</a>
        <a className={s.navLink} href="#why">Why Tabby</a>
        <Link href="/new" className={`${s.btn} ${s.btnSm}`}>Start a tab</Link>
      </nav>
    </header>
  );
}
