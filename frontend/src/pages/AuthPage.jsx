import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, Ticket, User } from 'lucide-react';
import { useAuth } from '../context/authContextValue';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const fromLocation = location.state?.from;
  const redirectTarget = fromLocation
    ? `${fromLocation.pathname || '/'}${fromLocation.search || ''}`
    : '/';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setServerError('');
  };

  const validateForm = () => {
    const nextErrors = {};

    if (mode === 'register') {
      if (!fullName.trim()) {
        nextErrors.fullName = 'Full name is required.';
      } else if (fullName.trim().length < 2) {
        nextErrors.fullName = 'Full name must be at least 2 characters.';
      }
    }

    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    if (mode === 'register') {
      if (!confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.';
      } else if (confirmPassword !== password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const validationErrors = validateForm();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await register({ name: fullName.trim(), email: email.trim(), password });
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const apiMessage =
        err?.response?.data?.message ||
        'Unable to complete request. Please check your connection and try again.';
      setServerError(apiMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) {
      setServerError('');
    }
  };

  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0d1322] p-6 shadow-2xl sm:p-8">
        {/* Header */}
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-600/25">
            <Ticket className="h-6 w-6 text-white" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white">
            {mode === 'login' ? 'Welcome back to Book My Fav' : 'Create your Book My Fav ID'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Access stadium e-tickets, fast seat holds, and match alerts.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="mt-6 grid grid-cols-2 rounded-xl border border-white/10 bg-[#151e33] p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === 'register'
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 p-3.5 text-xs text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Authentication Form */}
        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-fullname"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Full Name <span className="text-orange-400">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-fullname"
                  type="text"
                  value={fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('fullName');
                  }}
                  placeholder="Aarav Sharma"
                  className={`w-full rounded-xl border bg-[#151e33] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none ${
                    errors.fullName
                      ? 'border-red-500 focus:border-red-400'
                      : 'border-white/10 focus:border-orange-500'
                  }`}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Email Address <span className="text-orange-400">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                value={email}
                aria-invalid={Boolean(errors.email)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="fan@bookmyfav.in"
                className={`w-full rounded-xl border bg-[#151e33] py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none ${
                  errors.email
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-white/10 focus:border-orange-500'
                }`}
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Password <span className="text-orange-400">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                aria-invalid={Boolean(errors.password)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                placeholder="Minimum 8 characters"
                className={`w-full rounded-xl border bg-[#151e33] py-2.5 pl-10 pr-11 text-sm text-white placeholder-slate-500 focus:outline-none ${
                  errors.password
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-white/10 focus:border-orange-500'
                }`}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Confirm Password <span className="text-orange-400">*</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="Re-enter password"
                  className={`w-full rounded-xl border bg-[#151e33] py-2.5 pl-10 pr-11 text-sm text-white placeholder-slate-500 focus:outline-none ${
                    errors.confirmPassword
                      ? 'border-red-500 focus:border-red-400'
                      : 'border-white/10 focus:border-orange-500'
                  }`}
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-white"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-red-600 py-3 text-sm font-bold text-white shadow-lg shadow-orange-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? mode === 'login'
                ? 'Signing In...'
                : 'Creating Account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Want to browse matches first?{' '}
          <Link to="/explore" className="font-semibold text-orange-400 hover:underline">
            Explore Sports
          </Link>
        </p>
      </div>
    </div>
  );
}
