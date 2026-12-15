import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { Nav } from "./nav";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Praat",
  description: "Learn Dutch with an AI tutor",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrumentSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans md:flex-row">
        <Suspense fallback={<NavShell />}>
          <Nav />
        </Suspense>
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-8 md:py-12">{children}</main>
      </body>
    </html>
  );
}

function NavShell() {
  return <div className="h-14 shrink-0 border-b border-line md:h-auto md:w-48 md:border-r md:border-b-0" />;
}
