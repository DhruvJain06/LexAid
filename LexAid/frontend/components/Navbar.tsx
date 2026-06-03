'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearSession, getSession } from '@/lib/api';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/chat', label: '⚖️ Ask Legal AI' },
  { href: '/consult', label: '🔍 Get Help' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<{ role: string | null; email: string | null }>({
    role: null,
    email: null,
  });

  useEffect(() => {
    const s = getSession();
    setSession({ role: s.role, email: s.email });
  }, [pathname]);

  const handleLogout = () => {
    clearSession();
    setSession({ role: null, email: null });
    router.push('/');
  };

  return (
    <nav className="navbar">
      {/* Brand */}
      <Link href="/" className="navbar-brand">
        <span className="logo-icon">⚖️</span>
        <span className="gradient-text">LexAid</span>
      </Link>

      {/* Nav links */}
      <div className="navbar-nav">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`nav-link${pathname === link.href ? ' active' : ''}`}
          >
            {link.label}
          </Link>
        ))}
        {session.role === 'lawyer' && (
          <Link
            href="/dashboard"
            className={`nav-link${pathname === '/dashboard' ? ' active' : ''}`}
          >
            📋 Dashboard
          </Link>
        )}
      </div>

      {/* Actions */}
      <div className="navbar-actions">
        {session.email ? (
          <>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {session.role === 'lawyer' ? '👩‍⚖️' : '👤'} {session.email}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link href="/login" className="btn btn-primary btn-sm">
            Login / Register
          </Link>
        )}
      </div>
    </nav>
  );
}
