import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { PlayerProvider } from "@/components/PlayerContext";
import { PlayerBar } from "@/components/PlayerBar";
import { SidebarUser } from "@/components/SidebarUser";
import { TopNav } from "@/components/TopNav";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EchoGrove",
  description: "Music, owned by the people who make and buy it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="bg-black text-white h-screen flex flex-col overflow-hidden selection:bg-emerald-500/30">
        <PlayerProvider>
          
          <div className="flex flex-1 overflow-hidden">
            {/* Left Sidebar */}
            <aside className="w-64 bg-neutral-950 flex-col hidden md:flex border-r border-neutral-900 p-4">
              <div className="mb-8 px-2">
                <Link href="/" className="text-2xl font-black tracking-tighter text-emerald-400">
                  EchoGrove<span className="text-white">.</span>
                </Link>
              </div>
              
              <nav className="flex-1 space-y-1">
                <Link href="/" className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors text-sm font-semibold text-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path></svg>
                  Home
                </Link>
                <Link href="/" className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors text-sm font-medium text-neutral-400 hover:text-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                  Explore
                </Link>
                <Link href="/me/copies" className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors text-sm font-medium text-neutral-400 hover:text-white mt-6">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
                  My Collection
                </Link>
              </nav>
              
              <div className="mt-auto pt-6 border-t border-neutral-800">
                <SidebarUser />
              </div>
            </aside>

            {/* Main Scrollable Content */}
            <main className="flex-1 bg-gradient-to-b from-neutral-900 to-neutral-950 overflow-y-auto relative pb-24 flex flex-col">
              <TopNav />
              <div className="flex-1">
                {children}
              </div>
            </main>
          </div>
          
          <PlayerBar />
        </PlayerProvider>
      </body>
    </html>
  );
}