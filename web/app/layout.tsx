import type { Metadata } from "next";
import { Caveat, Fredoka, Nunito } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin", "latin-ext"] });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin", "latin-ext"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Fehgurinhas — Álbum Natal 26",
  description: "Álbum de figurinhas do evento de Natal do Arabe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${fredoka.variable} ${nunito.variable} ${caveat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
