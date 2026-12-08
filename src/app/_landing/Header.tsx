import Link from "next/link";
import { Logo } from "@/components/Logo";
import s from "./landing.module.css";

export function Header() {
  return (
    <header className={`${s.wrap} ${s.header}`}>
      <Logo href="#top" size="lg" />
      <nav aria-label="Main" className={s.nav}>
        <a className={s.navLink} href="#how">How it works</a>
        <a className={s.navLink} href="#why">Why Tabby</a>
        <Link href="/new" className={`${s.btn} ${s.btnSm}`}>Start a tab</Link>
      </nav>
    </header>
  );
}
