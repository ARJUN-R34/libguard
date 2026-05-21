import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LibGuard — Supply Chain Attack Registry',
  description: 'Protect your projects from malicious npm packages',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen text-neutral-100 antialiased">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="animate-pulse-glow absolute -top-40 left-1/4 h-80 w-80 rounded-full bg-amber-500/10 blur-[100px]" />
          <div className="animate-pulse-glow absolute -bottom-40 right-1/4 h-80 w-80 rounded-full bg-violet-500/8 blur-[100px]" style={{ animationDelay: '2s' }} />
        </div>
        <div className="relative">{children}</div>
      </body>
    </html>
  );
}
