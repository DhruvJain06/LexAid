import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { clearSession, getSession, getActiveAppointment, subscribeToClientAppointments } from '@/lib/lexaid-api';
import LanguageToggle from '@/components/lexaid/LanguageToggle';
import { useLanguage } from '@/contexts/LanguageContext';

const BASE_LINKS = [
  { href: '/',        labelKey: 'nav.home' },
  { href: '/chat',    labelKey: 'nav.askAI' },
  { href: '/consult', labelKey: 'nav.getHelp' },
  { href: '/subscribe', labelKey: 'nav.subscribe' },
];

const CLIENT_LINKS = [
  { href: '/client/dashboard',   labelKey: 'nav.dashboard' },
  { href: '/my-appointments',    labelKey: 'nav.appointments' },
  { href: '/documents/review',   labelKey: 'nav.docReview' },
];

const LAWYER_LINKS = [
  { href: '/dashboard',    labelKey: 'nav.dashboard' },
  { href: '/lawyer/slots', labelKey: 'nav.appointments' },
];

export default function LexAidNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [session, setSession] = useState<{ role: string | null; email: string | null; userId: number | null }>({
    role: null, email: null, userId: null,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  useEffect(() => {
    const s = getSession();
    setSession({ role: s.role, email: s.email, userId: s.userId ?? null });
  }, [location.pathname]);

  // Poll + Realtime: detect active consultation for clients
  useEffect(() => {
    if (session.role !== 'citizen' || !session.userId) { setActiveRoomId(null); return; }
    const clientId = session.userId;

    // Immediate check on role/user change
    const check = () =>
      getActiveAppointment(clientId)
        .then((a) => setActiveRoomId(a?.room_id ?? null))
        .catch(() => {});
    check();

    // Poll every 10 s so the button appears within 10 s of slot window opening
    const timer = setInterval(check, 10_000);

    // Realtime: flip button on instantly when status → 'active' or back to null when completed
    const unsub = subscribeToClientAppointments(clientId, (updated) => {
      if (updated.status === 'active' && updated.room_id) {
        setActiveRoomId(updated.room_id as string);
      } else if (
        updated.status === 'completed' ||
        updated.status === 'cancelled' ||
        updated.status === 'violated'
      ) {
        // Re-check in case there's another active appt
        check();
      }
    });

    return () => {
      clearInterval(timer);
      unsub();
    };
  }, [session.role, session.userId]);

  const handleLogout = () => {
    clearSession();
    setActiveRoomId(null);
    setSession({ role: null, email: null, userId: null });
    navigate('/');
  };

  const roleLinks = session.role === 'lawyer' ? LAWYER_LINKS : session.role === 'citizen' ? CLIENT_LINKS : [];
  const allLinks = [...BASE_LINKS, ...roleLinks];

  const NAV_ICONS: Record<string, string> = {
    'nav.home': 'Home', 'nav.askAI': '⚖️ ', 'nav.getHelp': '🔍 ',
    'nav.subscribe': '💎 ', 'nav.docReview': '📄 ',
    'nav.dashboard': '🏠 ', 'nav.appointments': '📋 ',
  };

  const linkStyle = (href: string): React.CSSProperties => ({
    padding: '6px 14px', borderRadius: 8, fontSize: 14, fontWeight: 500,
    textDecoration: 'none',
    color: location.pathname === href ? 'var(--lx-text)' : 'var(--lx-text-muted)',
    background: location.pathname === href ? 'rgba(109,95,245,0.12)' : 'transparent',
    transition: 'color 0.15s, background 0.15s',
  });

  return (
    <nav className="lx-navbar">
      {/* Brand */}
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', flexShrink: 0 }}>
        <span style={{ fontSize: 22 }}>⚖️</span>
        <span className="lx-gradient-text" style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>
          LexAid
        </span>
      </Link>

      {/* Desktop nav */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }} className="hidden md:flex">
        {allLinks.map((link) => (
          <Link key={link.href} to={link.href} style={linkStyle(link.href)}>
            {(NAV_ICONS[link.labelKey] ?? '') + t(link.labelKey)}
          </Link>
        ))}
        {/* Live consultation button — injected right after "Get Help" for clients */}
        {activeRoomId && session.role === 'citizen' && (
          <button
            onClick={() => navigate(`/room/${activeRoomId}`)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 14px', borderRadius: 8, fontSize: 14, fontWeight: 600,
              background: 'rgba(16,185,129,0.15)',
              border: '1px solid rgba(16,185,129,0.4)',
              color: '#10b981', cursor: 'pointer',
              transition: 'background 0.15s, box-shadow 0.15s',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(16,185,129,0.25)';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 10px rgba(16,185,129,0.35)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'rgba(16,185,129,0.15)';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = 'none';
            }}
          >
            <span style={{
              width: 8, height: 8, borderRadius: '50%', background: '#10b981',
              display: 'inline-block', flexShrink: 0,
              boxShadow: '0 0 6px #10b981',
              animation: 'lx-pulse 1.5s infinite',
            }} />
            {t('nav.consultation')}
          </button>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <LanguageToggle />
        {session.email ? (
          <>
            <span style={{ fontSize: 12, color: 'var(--lx-text-muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {session.role === 'lawyer' ? '👩‍⚖️' : '👤'} {session.email}
            </span>
            <button className="lx-btn lx-btn-ghost lx-btn-sm" onClick={handleLogout}>{t('nav.logout')}</button>
          </>
        ) : (
          <Link to="/login" className="lx-btn lx-btn-primary lx-btn-sm" style={{ textDecoration: 'none' }}>
            {t('nav.login')}
          </Link>
        )}
        {/* Mobile hamburger */}
        <button className="lx-btn lx-btn-ghost lx-btn-sm md:hidden" onClick={() => setMenuOpen((v) => !v)} style={{ padding: '5px 8px' }}>
          ☰
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div style={{
          position: 'absolute', top: 64, left: 0, right: 0,
          background: 'rgba(8,11,26,0.98)', backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--lx-border)',
          padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4, zIndex: 100,
        }}>
          {/* Return to Room — pinned at top of mobile menu */}
          {activeRoomId && (
            <button
              onClick={() => { navigate(`/room/${activeRoomId}`); setMenuOpen(false); }}
              style={{
                padding: '12px 14px', borderRadius: 10, fontSize: 14, fontWeight: 700,
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#fff', border: 'none', cursor: 'pointer', textAlign: 'left',
                marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', display: 'inline-block' }} />
              {t('nav.consultation')}
            </button>
          )}
          {allLinks.map((link) => (
            <Link
              key={link.href} to={link.href} onClick={() => setMenuOpen(false)}
              style={{ padding: '10px 14px', borderRadius: 8, fontSize: 14, fontWeight: 500, textDecoration: 'none', color: 'var(--lx-text-muted)' }}
            >
              {(NAV_ICONS[link.labelKey] ?? '') + t(link.labelKey)}
            </Link>
          ))}
          {session.email && (
            <button
              onClick={() => { handleLogout(); setMenuOpen(false); }}
              style={{ padding: '10px 14px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontSize: 14, color: '#f87171', borderRadius: 8 }}
            >
              {t('nav.logout')}
            </button>
          )}
        </div>
      )}
    </nav>
  );
}

