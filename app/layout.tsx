import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'A?Z Master Prompt Generator',
  description: 'Generate a single master prompt with every feature of a website',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <div className="max-w-4xl mx-auto p-6">
          {children}
        </div>
      </body>
    </html>
  );
}
