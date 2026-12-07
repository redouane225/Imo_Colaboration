import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "IMO dz — Suivi de projet",
  description: "Plateforme privée de suivi de projet et de réunions.",
};

const themeInit = `(function(){try{var t=null;try{t=localStorage.getItem("imo_theme")}catch(e){}if(!t){var m=document.cookie.match(/(?:^|; )imo_theme=(dark|light)/);t=m?m[1]:null}if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        {children}
      </body>
    </html>
  );
}
