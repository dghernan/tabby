import s from "./landing.module.css";

export function Footer() {
  return (
    <footer className={`${s.wrap} ${s.footer}`}>
      <span className={s.type}>© 2026 Tabby · Made for group dinners</span>
      <nav aria-label="Footer" className={s.footerNav}>
        <a href="#top">Back to top</a>
      </nav>
    </footer>
  );
}
