import localFont from "next/font/local";

export const bodyFont = localFont({
  src: "../docs/report-assets/DMSans.ttf",
  weight: "100 1000",
  variable: "--font-body",
  display: "swap",
});
export const displayFont = localFont({
  src: "../docs/report-assets/Fraunces.ttf",
  weight: "100 900",
  variable: "--font-display",
  display: "swap",
});
export const brandFonts = `${bodyFont.variable} ${displayFont.variable} ${bodyFont.className}`;
