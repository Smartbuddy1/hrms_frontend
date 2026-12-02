import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Smartphone, Lock, Eye, EyeOff, Sun, Moon, Loader2, ArrowRight, LockKeyhole } from 'lucide-react';
import { Notice } from '../components/Hrms';
import logoImg from '../assets/logo.png';
import { useNotify } from '../components/Notifications';

const Login = () => {
  const notify=useNotify();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const { user, login, loading: sessionLoading, sessionError, retrySession } = useAuth();
  const [mobileTouched, setMobileTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const formRef = useRef(null);
  const navigate = useNavigate();
  const mobileError = !username.trim() ? 'Enter your registered mobile number.' :
    /^\d{10}$/.test(username) ? '' : 'Enter exactly 10 digits.';
  const passwordError = !password ? 'Enter your password.' :
    password.length < 6 ? 'Password must contain at least 6 characters.' : '';

  // Local theme state synchronized with document and localStorage
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setAttempted(true);
    if (loading || sessionLoading || mobileError || passwordError) return;
    setLoading(true);

    try {
      await login(username, password);
      navigate('/dashboard', { replace: true });
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  };

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <main className="auth-split-container" style={{ padding: '1rem', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', overflow: 'hidden' }}>
      {/* Decorative Animated Mesh Blobs */}
      <div className="auth-bg-shape-1"></div>
      <div className="auth-bg-shape-2"></div>

      {/* Glassmorphic Theme Switcher */}
      <button 
        type="button"
        className="auth-theme-toggle"
        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
      >
        {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
      </button>
      
      {/* Centered Auth Card */}
      <div className="auth-card" style={{ width: '100%', maxWidth: '400px', backgroundColor: theme === 'dark' ? 'var(--surface-bg)' : '#ffffff', borderRadius: '24px', overflow: 'hidden', border: '1px solid var(--border-color)', boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.08)', zIndex: 10, padding: '2.5rem 2rem' }}>
        {/* Top Header Section */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <img 
            src={logoImg} 
            alt="Aarya Innovtech" 
            style={{ 
              height: '80px', 
              width: 'auto',
              maxWidth: '100%',
              margin: '0 auto 1.25rem auto', 
              display: 'block',
              objectFit: 'contain',
              backgroundColor: theme === 'dark' ? '#ffffff' : 'transparent',
              padding: theme === 'dark' ? '8px 16px' : '0',
              borderRadius: theme === 'dark' ? '12px' : '0'
            }} 
          />
          <h1 style={{ fontSize: '1.65rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '0.3rem', letterSpacing: '-0.02em' }}>Welcome</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: '500' }}>Sign in to your Aarya Innovtech HRMS portal</p>
        </div>

        {/* Form Section */}
        <div>
          {(error?.message || sessionError) && <p className="hrms-muted" role="status" style={{ marginBottom: '0.75rem' }}>{error?.message || sessionError}</p>}
          <Notice state={error ? {
            error: error.message,
            reload: !error.status || error.status >= 500 ? () => formRef.current?.requestSubmit() : undefined,
          } : { error: sessionError, reload: retrySession }} />
          
          <form ref={formRef} onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Mobile Number Input */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="login-mobile" className="form-label">Mobile Number</label>
              <div className="input-with-icon" style={{ position: 'relative' }}>
                <Smartphone size={18} className="input-icon" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  id="login-mobile"
                  onBlur={() => setMobileTouched(true)}
                  type="tel"
                  autoComplete="username"
                  className="form-input"
                  style={{ paddingLeft: '2.75rem', height: '3.25rem', fontSize: '1rem', backgroundColor: 'var(--surface-bg)' }}
                  placeholder="Enter 10-digit mobile number"
                  value={username}
                  onChange={event => { setUsername(event.target.value); setError(null); }}
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  aria-invalid={Boolean((attempted || mobileTouched) && mobileError)}
                  aria-describedby={(attempted || mobileTouched) && mobileError ? 'login-mobile-error' : undefined}
                  required
                />
              </div>
              {(attempted || mobileTouched) && mobileError && <span className="hrms-field-error" role="alert" id="login-mobile-error">{mobileError}</span>}
            </div>

            {/* Password Input */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="login-password" className="form-label">Password</label>
              <div className="input-with-icon" style={{ position: 'relative' }}>
                <Lock size={18} className="input-icon" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  id="login-password"
                  onBlur={() => setPasswordTouched(true)}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input"
                  style={{ paddingLeft: '2.75rem', height: '3.25rem', fontSize: '1rem', backgroundColor: 'var(--surface-bg)' }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={event => { setPassword(event.target.value); setError(null); }}
                  maxLength={128}
                  minLength={6}
                  aria-invalid={Boolean((attempted || passwordTouched) && passwordError)}
                  aria-describedby={(attempted || passwordTouched) && passwordError ? 'login-password-error' : undefined}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {(attempted || passwordTouched) && passwordError && <span className="hrms-field-error" role="alert" id="login-password-error">{passwordError}</span>}
            </div>

            {/* Forgot Password */}
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <a 
                href="#" 
                style={{ color: 'var(--primary-color)', fontSize: '0.85rem', fontWeight: '500', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                onClick={(e) => { 
                  e.preventDefault(); 
                  notify('Please contact your administrator to reset your password.');
                }}
              >
                <LockKeyhole size={14} /> Forgot Password?
              </a>
            </div>
            
            {/* Submit Button */}
            <button 
              type="submit" 
              className="btn btn-primary btn-block"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '3.25rem', fontSize: '1rem', marginTop: '0.5rem' }}
              disabled={loading || sessionLoading}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Logging in...
                </>
              ) : (
                <>
                  Login to Continue
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
          <Link className="btn btn-secondary btn-block" style={{marginTop:'1rem'}} to="/medical-leave-request">Leave Request Form</Link>
        </div>
      </div>

    </main>
  );

};

export default Login;
