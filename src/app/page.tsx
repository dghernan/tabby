import type { Metadata } from "next";
import { caprasimo, specialElite } from "./_landing/fonts";
import { FinalCTA } from "./_landing/FinalCTA";
import { Footer } from "./_landing/Footer";
import { Header } from "./_landing/Header";
import { Hero } from "./_landing/Hero";
import { HowItWorks } from "./_landing/HowItWorks";
import s from "./_landing/landing.module.css";
import { WhyTabby } from "./_landing/WhyTabby";

const title = "Tabby — split the bill by what you ordered";
const description =
  "Snap the receipt, share one link, and everyone claims what they ordered. Tax and tip split in proportion, paid back by Interac e-Transfer. No sign-ups for guests.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", siteName: "Tabby" },
};

// Marketing homepage. The app starts at /new; guests open /b/[id].
export default function Landing() {
  return (
    <div className={`${s.landing} ${caprasimo.variable} ${specialElite.variable}`}>
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <WhyTabby />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
