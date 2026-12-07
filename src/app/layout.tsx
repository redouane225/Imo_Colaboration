import type { Metadata } from "next";
import { Inter } from "next/font/google";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "IMO dz — Suivi de projet",
  description: "Plateforme privée de suivi de projet et de réunions.",
};

const themeInit = `(function(){try{var t=null;try{t=localStorage.getItem("imo_theme")}catch(e){}if(!t){var m=document.cookie.match(/(?:^|; )imo_theme=(dark|light)/);t=m?m[1]:null}if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        {children}
      </body>
    </html>
  );
}
