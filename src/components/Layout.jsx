import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Briefcase, CalendarDays, ClipboardList, FileClock, FileSearch, Folder, LayoutDashboard, LogOut, Menu, Moon, Phone, Settings as SettingsIcon, ShieldCheck, Sun, User, Users } from 'lucide-react';
import { hrRole, useAuth } from '../context/AuthContext';
import Footer from './Footer';
import { Notice } from './Hrms';
import logo from '../assets/logo.png';

const dashboard = { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard };
const hrNavigation = [
  dashboard,
  { name: 'Employee Master', href: '/employees', icon: Users },
  { name: 'Recruitment', href: '/recruitment', icon: ClipboardList },
  { name: 'Employee Onboarding', href: '/onboarding', icon: Folder },
  { name: 'Leave Management', href: '/leave', icon: CalendarDays },
  { name: 'Outdoor Duty', href: '/od', icon: Briefcase },
  { name: 'Resignations', href: '/resignations', icon: FileClock },
  { name: 'Resume Matching', href: '/resume-matching', icon: FileSearch },
  { name: 'Settings', href: '/settings', icon: SettingsIcon },
];
const employeeNavigation = [
  dashboard,
  { name: 'My Profile', href: '/profile', icon: User },
  { name: 'My Leave', href: '/leave', icon: CalendarDays },
  { name: 'My Outdoor Duty', href: '/od', icon: Briefcase },
  { name: 'My Documents', href: '/documents', icon: Folder },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  async function signOut() {
    await logout();
    navigate('/login', { replace: true });
  }
  return <WorkspaceLayout user={user} navigation={hrRole(user) ? hrNavigation : employeeNavigation} onSignOut={signOut} />;
}

export function LocalPreviewLayout() {
  return <WorkspaceLayout navigation={[dashboard]} />;
}

function WorkspaceLayout({ user, navigation, onSignOut }) {
  const location = useLocation();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [sidebar, setSidebar] = useState(false);
  const [error, setError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const accountRef = useRef(null);
  const accountButton = useRef(null);
  const title = navigation.find(item => location.pathname === item.href || location.pathname.startsWith(item.href + '/'))?.name;
  const name = user?.name ?? 'Local preview';

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);
  useEffect(() => setSidebar(false), [location.pathname]);
  useEffect(() => setAccountOpen(false), [location.pathname]);
  useEffect(() => {
    if (!accountOpen) return;
    const outside = event => { if (!accountRef.current?.contains(event.target)) setAccountOpen(false); };
    const escape = event => {
      if (event.key === 'Escape') { setAccountOpen(false); accountButton.current?.focus(); }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [accountOpen]);
  useEffect(() => {
    if (!sidebar) return;
    const close = event => { if (event.key === 'Escape') setSidebar(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [sidebar]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setError('');
    try {
      await onSignOut();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="app-layout">
      {sidebar && <button className="sidebar-overlay open" aria-label="Close navigation" onClick={() => setSidebar(false)} />}
      <aside id="hrms-navigation" className={'sidebar' + (sidebar ? ' open' : '')}>
        <div className="sidebar-header hrms-brand">
          <div className="hrms-brand-box"><img src={logo} alt="Aarya Innovtech Pvt. Ltd." /></div>
        </div>
        <div className="sidebar-nav">
          <div className="sidebar-nav-title">Main Menu</div>
          <nav aria-label="Main menu">
            {navigation.map(({ name, href, icon: Icon }) => (
              <NavLink key={href} to={href} className="sidebar-link" onClick={() => setSidebar(false)}>
                <Icon className="sidebar-link-icon" size={20} aria-hidden="true" />{name}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{name.charAt(0).toUpperCase()}</div>
            <div className="user-details">
              <p className="user-name">{name}</p>
              {user && <p className="user-role">{user.role}</p>}
            </div>
          </div>
          {onSignOut && <button onClick={signOut} disabled={signingOut} className="logout-btn" title="Sign out" aria-label="Sign out"><LogOut size={20} /></button>}
        </div>
      </aside>
      <main className="main-content">
        <header className="top-header hrms-header">
          <div className="hrms-inline">
            <button className="hamburger-menu hrms-icon" aria-controls="hrms-navigation" aria-expanded={sidebar}
              aria-label="Open navigation" onClick={() => setSidebar(true)}><Menu size={24} /></button>
            <div className="page-title">{title || 'HRMS'}</div>
          </div>
          <div className="hrms-inline">
            <button type="button" className="hrms-icon" aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <span className="hrms-header-user">{name}</span>
            {user && <div className="hrms-account" ref={accountRef} onBlur={event => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
            }}>
              <button ref={accountButton} type="button" className="hrms-account-trigger" aria-label="Open account details"
                aria-expanded={accountOpen} aria-controls="hrms-account-details" onClick={() => setAccountOpen(value => !value)}>
                <User size={28} aria-hidden="true" />
              </button>
              {accountOpen && <section id="hrms-account-details" className="hrms-account-panel" aria-label="Account details">
                <div className="hrms-account-banner">
                  <div className="hrms-account-avatar"><User size={52} aria-hidden="true" /></div>
                  <h2>{name}</h2>
                  <span className="hrms-account-role">{user.role}</span>
                </div>
                <div className="hrms-account-body">
                  <h3>Account details</h3>
                  <div className="hrms-account-detail">
                    <span className="hrms-account-symbol"><Phone size={24} aria-hidden="true" /></span>
                    <div><strong>{user.mobile || 'Not available'}</strong><small>User ID / Mobile</small></div>
                  </div>
                  <div className="hrms-account-detail hrms-account-security">
                    <span className="hrms-account-symbol"><ShieldCheck size={25} aria-hidden="true" /></span>
                    <div><strong>{user.role} Access</strong><small>Security Level</small></div>
                  </div>
                </div>
                <button type="button" className="hrms-account-logout" disabled={signingOut} onClick={signOut}>
                  <LogOut size={23} aria-hidden="true" />{signingOut ? 'Signing out…' : 'Secure Logout'}
                </button>
              </section>}
            </div>}
          </div>
        </header>
        <div className="page-content hrms-content">
          <Notice state={{error}}/>
          <Outlet />
          <Footer />
        </div>
      </main>
    </div>
  );
}
