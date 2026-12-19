import type { Metadata } from "next";
import "./globals.css";
import { PlatformProvider } from "@/components/PlatformProvider";
import { Header } from "@/components/Header";
import { StoreLocatorModal } from "@/components/StoreLocatorModal";
import { CartDrawer } from "@/components/CartDrawer";

export const metadata: Metadata = {
  title: "Multi-Tenant Location-Based Ordering Platform",
  description:
    "Themeable QSR ordering platform for business contractors with store locator and item customization.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <PlatformProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-black/10 bg-surface py-8 mt-16">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
              <div>
                <strong className="text-ink">Multi-Tenant Ordering Platform</strong> ·
                Dynamic CSS-Variable Theming & Location-Aware Store Routing
              </div>
              <div>
                API v1: <code>/api/v1/tenant/config</code> ·{" "}
                <code>/api/v1/stores/nearby</code> · <code>/api/v1/menu</code> ·{" "}
                <code>/api/v1/orders</code>
              </div>
            </div>
          </footer>
          <StoreLocatorModal />
          <CartDrawer />
        </PlatformProvider>
      </body>
    </html>
  );
}
