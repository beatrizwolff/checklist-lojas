import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cyclone Checklist',
  description: 'Checklist de visitas dos supervisores Cyclone',
  icons: { icon: '/logo-cyclone.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
