import { Metadata } from "next";
import { Figtree, Syne } from "next/font/google";
import { ReactNode } from "react";
import "./globals.css";
import { getSession } from "@/src/lib/session";
import { getWalletBalance } from "@/src/features/economy/economy.service";
import { countIncomingTrades } from "@/src/features/trades/trades.service";
import { countUnread } from "@/src/features/notifications/notifications.service";
import { countUnreadMessages } from "@/src/features/messages/messages.service";
import { RealtimeProvider } from "@/src/features/realtime/RealtimeProvider";
import { SideNav } from "@/src/components/layout/SideNav";
import { TopBar } from "@/src/components/layout/TopBar";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/src/lib/site";

const syne = Syne({ variable: "--font-syne", subsets: ["latin"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  const [gold, incomingTrades, unreadNotifications, unreadMessages] = session
    ? await Promise.all([
        getWalletBalance(session.user.id),
        countIncomingTrades(session.user.id),
        countUnread(session.user.id),
        countUnreadMessages(session.user.id),
      ])
    : [0, 0, 0, 0];

    const navUser =session?{
      name:session.user.name,
      gold,
      role:session.user.role,
      incomingTrades,
      unreadNotifications,
      unreadMessages
    }:null

  return (
    <html lang="en">
      <body
        className={`${syne.variable} ${figtree.variable} bg-paper font-sans text-ink antialiased`}
      >
        <RealtimeProvider userId={session?.user.id ?? null}>
          <div className="min-h-screen lg:grid lg:grid-cols-[88px_minmax(0,1fr)]">
            <SideNav user={navUser} />
            <div className="min-w-0 px-4 pt-5 sm:px-8 lg:pb-16">
              <div className="mx-auto max-w-[1280px]">
 <TopBar user={navUser} />
                <main className="mt-6">{children}</main>
              </div>
            </div>
          </div>
        </RealtimeProvider>
      </body>
    </html>
  );
}
