// app/layout.tsx
import type { ReactNode } from 'react';
import './globals.css';

export const metadata = {
  title: 'AuraSplit',
  description:
    'Gruppi d’acquisto per fragranze di nicchia: con AuraSplit paghi solo i ml che ti servono.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it" suppressHydrationWarning>
      <body className="min-h-screen bg-[#F7F3ED] text-[#111111]">
        {children}
      </body>
    </html>
  );
}
