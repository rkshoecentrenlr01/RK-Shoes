import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { SiteDataProvider } from "@/context/SiteDataContext";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import Footer from "@/components/Footer";
import RunningAnnouncement from "@/components/RunningAnnouncement";

export const metadata: Metadata = {
  title: "RK Shoes | Partner Stock & Order Portal — Walkaroo, VKC & Paragon",
  description:
    "Authorized wholesale footwear distributor for Walkaroo, VKC, and Paragon. Browse live admin-verified stock and place carton orders online.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-white text-brand-ink min-h-screen flex flex-col"
      >
        <StoreProvider>
          <SiteDataProvider>
            <Navbar />
            <main className="flex-1 pb-28 lg:pb-10">{children}</main>
            <Footer />
            <RunningAnnouncement />
            <CartDrawer />
          </SiteDataProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
