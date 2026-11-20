import './globals.css';

import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

// Self-hosted Inter (OFL), the same files as the patient app. No network font fetch.
const inter = localFont({
  src: [
    { path: './fonts/Inter-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/Inter-Medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/Inter-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: './fonts/Inter-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VerdaSense Clinic',
  description: 'Clinician dashboard for VerdaSense wound monitoring.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans text-body-sm">{children}</body>
    </html>
  );
}
