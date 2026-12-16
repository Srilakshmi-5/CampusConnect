import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { ELIGIBILITY_OPTIONS, type EligibilityYear } from '@shared/types';
import { useAuth } from '../context/AuthContext';
import { useOpportunities } from '../context/OpportunityContext';

export function LoginPage() {
  const { login, loginDemo, register, confirmRegistration, isMockMode } =
    useAuth();
  const { notify } = useOpportunities();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const [mode, setMode] = useState<'signin' | 'signup' | 'confirm'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState<EligibilityYear>('2nd Year');
  const [confirmCode, setConfirmCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signin') {
        const signedInUser = await login(email, password);
        notify(`Welcome back, ${signedInUser.name}!`, 'success');
        navigate(
          signedInUser.role === 'admin' && redirectTo === '/dashboard'
            ? '/admin'
            : redirectTo,
          { replace: true }
        );
      } else if (mode === 'signup') {
        const res = await register({ name, email, password, yearOfStudy });
        if (res.needsConfirmation) {
          notify('Check your email for a Cognito verification code.', 'info');
          setMode('confirm');
        } else {
          notify('Account created! Welcome to CampusConnect.', 'success');
          navigate(redirectTo, { replace: true });
        }
      } else {
        await confirmRegistration(email, confirmCode);
        notify('Email verified! You can now sign in.', 'success');
        setMode('signin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: 'student' | 'admin') => {
    setError(null);
    setLoading(true);
    try {
      const demoUser = await loginDemo(role);
      notify(`Signed in as ${demoUser.name}`, 'success');
      navigate(role === 'admin' ? '/admin' : redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="cc-card p-6 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {mode === 'signin'
              ? 'Sign In to CampusConnect'
              : mode === 'signup'
                ? 'Create Student Account'
                : 'Verify Your Email'}
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            {isMockMode
              ? 'Local development auth active (Cognito-compatible roles)'
              : 'Secured by Amazon Cognito User Pool'}
          </p>
        </div>

        {mode !== 'confirm' && (
          <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'signin'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="cc-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Academic Year
                </label>
                <select
                  value={yearOfStudy}
                  onChange={(e) =>
                    setYearOfStudy(e.target.value as EligibilityYear)
                  }
                  className="cc-input"
                >
                  {ELIGIBILITY_OPTIONS.filter((y) => y !== 'All').map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@campusconnect.edu"
              className="cc-input"
            />
          </div>

          {mode !== 'confirm' ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="cc-input"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Verification Code
              </label>
              <input
                type="text"
                required
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                placeholder="6-digit code"
                className="cc-input"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="cc-btn-primary w-full py-2.5"
          >
            <KeyRound className="h-4 w-4" />
            {loading
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Student Account'
                  : 'Confirm Email'}
          </button>
        </form>

        {isMockMode && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
              Quick Local Demo Sign-In
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleDemoLogin('student')}
                className="cc-btn-secondary justify-center py-2 text-xs"
              >
                <UserCheck className="h-4 w-4 text-brand-600" />
                Demo Student
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleDemoLogin('admin')}
                className="cc-btn-secondary justify-center py-2 text-xs"
              >
                <ShieldCheck className="h-4 w-4 text-amber-600" />
                Demo Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
