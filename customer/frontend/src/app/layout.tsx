import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { MainLayout } from "@/components/layout/main-layout";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { RecentlyViewedProvider } from "@/contexts/RecentlyViewedContext";
import { CompareProvider } from "@/contexts/CompareContext";
import { AuthChecker } from "@/components/auth/AuthChecker";
import { LogoutNotification } from "@/components/auth/LogoutNotification";
import { ToastContainer } from "@/components/ui/toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ShopMart - Your One-Stop Shopping Destination",
  description: "Discover quality products at competitive prices. Shop for clothing, accessories, and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <NotificationProvider>
          <AuthProvider>
            <LogoutNotification />
            <AuthChecker>
              <RecentlyViewedProvider>
                <CompareProvider>
                  <CartProvider>
                    <MainLayout>
                      {children}
                    </MainLayout>
                    <ToastContainer />
                  </CartProvider>
                </CompareProvider>
              </RecentlyViewedProvider>
            </AuthChecker>
          </AuthProvider>
        </NotificationProvider>
      </body>
    </html>
  );
}
