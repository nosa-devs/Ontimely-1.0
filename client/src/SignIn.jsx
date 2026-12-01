import { useState } from 'react';
import {
  AppleLogoIcon,
  ArrowLeftIcon,
  EyeIcon,
  EyeSlashIcon,
  GoogleLogoIcon
} from '@phosphor-icons/react';
import { useAuth } from './context/AuthContext.jsx';

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function SignIn({
  onBackToWelcome,
  onSwitchToSignUp,
  onSignInSuccess,
  onForgotPassword
}) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setFormError('All fields are required.');
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      const authUser = await signIn({ email: trimmedEmail, password });
      setSubmitting(false);
      onSignInSuccess?.({
        id: authUser?.id,
        email: authUser?.email ?? trimmedEmail,
        user: authUser
      });
    } catch (err) {
      setFormError(err?.message || 'Invalid email or password.');
      setSubmitting(false);
    }
  };

  const handleUnsupportedOAuth = (provider) => {
    setFormError(
      `${provider} sign-in is not configured yet. Please sign in with email and password.`
    );
  };

  return (
    <div className="app auth-app">
      <div className="auth-top">
        <div className="auth-header">
          <button
            type="button"
            className="btn btn-ghost icon icon-sm"
            aria-label="Back to welcome"
            onClick={onBackToWelcome}
          >
            <ArrowLeftIcon size={18} />
          </button>
          <h2>Welcome back</h2>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="signin-email">Email</label>
            <input
              id="signin-email"
              type="email"
              placeholder="youremail@mail.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="signin-password">Password</label>
            <div className="auth-input-wrap">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formError) setFormError('');
                }}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeIcon size={18} /> : <EyeSlashIcon size={18} />}
              </button>
            </div>
            <button
              type="button"
              className="auth-inline-btn"
              onClick={onForgotPassword}
            >
              Forgot password?
            </button>
          </div>

          {formError && (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-md"
            disabled={submitting}
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="auth-divider">
            <span>Or continue with</span>
          </div>

          <div className="oauth-row">
            <button
              type="button"
              className="btn btn-ghost oauth-btn"
              onClick={() => handleUnsupportedOAuth('Google')}
            >
              <GoogleLogoIcon size={18} />
              <span>Google</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-md oauth-btn"
              onClick={() => handleUnsupportedOAuth('Apple')}
            >
              <AppleLogoIcon size={18} />
              <span>Apple</span>
            </button>
          </div>
        </form>

        <p className="auth-footer-link">
          Don’t have an Account?{' '}
          <button
            type="button"
            className="auth-inline-btn"
            onClick={onSwitchToSignUp}
          >
            Sign Up.
          </button>
        </p>
      </div>
    </div>
  );
}

export default SignIn;
