import type { Metadata } from 'next';
import './styles.css';
export const metadata: Metadata = { title: 'REBEL VPN', description: 'REBEL VPN management workspace' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
