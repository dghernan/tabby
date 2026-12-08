import { Caprasimo, Special_Elite } from "next/font/google";

// Landing-page fonts only. Courier Prime (400/700) comes from the root layout as --font-courier.
export const caprasimo = Caprasimo({ weight: "400", subsets: ["latin"], variable: "--font-caprasimo" });
export const specialElite = Special_Elite({ weight: "400", subsets: ["latin"], variable: "--font-special-elite" });
