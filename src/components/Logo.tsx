import Link from "next/link";
import s from "./Logo.module.css";

// The Tabby logo as a link. In-page anchors (#top) use a plain <a>; routes use next/link.
export function Logo({ href = "/", size = "sm", className = "" }: { href?: string; size?: "sm" | "lg"; className?: string }) {
  const art = (
    <>
      <span className={s.tab} aria-hidden="true" />
      <span className={s.body} aria-hidden="true">
        <span className={s.word}>tabby</span>
        <span className={s.rule} />
        <span className={s.dollar}>$</span>
      </span>
    </>
  );
  const cls = `${s.logo} ${s[size]} ${className}`;
  return href.startsWith("#") ? (
    <a href={href} aria-label="Tabby home" className={cls}>{art}</a>
  ) : (
    <Link href={href} aria-label="Tabby home" className={cls}>{art}</Link>
  );
}

// The compact app mark ("t" in a folder tab), used in the app's top bar.
export function LogoMark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} aria-label="Tabby home" className={s.mark}>
      <span className={s.markFolder} aria-hidden="true">
        <span className={s.markTab} />
        <span className={s.markBody}>t</span>
      </span>
    </Link>
  );
}
