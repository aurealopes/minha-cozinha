import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import "./globals.css";

const appSans = Instrument_Sans({
  variable: "--font-app",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Minha Cozinha",
  description: "Refeições com o que você tem em casa.",
  // Necessário para o iPhone abrir como app quando instalado pela tela inicial.
  appleWebApp: { capable: true, title: "Minha Cozinha", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f5f4ef",
  // Libera env(safe-area-inset-bottom) para a barra inferior não ficar sob o indicador do iPhone.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${appSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
