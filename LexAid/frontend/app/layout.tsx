import type { Metadata } from 'next';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'LexAid — Equal Justice for Every Indian',
  description:
    'Free AI-powered legal aid platform for Indian citizens. Get grounded legal information, AI triage, and lawyer consultations. Aligned with SDG 16.3.',
  keywords: 'legal aid India, RTI help, consumer rights India, free lawyer consultation',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="bg-blobs">
          <div className="bg-blob bg-blob-1" />
          <div className="bg-blob bg-blob-2" />
          <div className="bg-blob bg-blob-3" />
        </div>
        <div className="page-wrapper">{children}</div>
      </body>
    </html>
  );
}
