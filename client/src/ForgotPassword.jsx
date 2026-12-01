import { useState } from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { apiRequest } from './lib/api.js';

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function ForgotPassword({ onBackToSignIn, onCodeSent }) {
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setFormError('Email is required.');
      setStatusMessage('');
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      setStatusMessage('');
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email: trimmedEmail }
      });
      setStatusMessage(
        res?.message || `Reset code sent to ${trimmedEmail}.`
      );
      setSubmitting(false);
      onCodeSent?.({ email: trimmedEmail, devCode: res?.devCode });
    } catch (err) {
      setFormError(err?.message || 'Unable to send reset code.');
      setSubmitting(false);
    }
  };

  return (
    <div className="app auth-app">
      <div className="auth-top">
        <div className="auth-header">
          <button
            type="button"
            className="btn btn-ghost icon icon-sm"
            aria-label="Back to sign in"
            onClick={onBackToSignIn}
          >
            <ArrowLeftIcon size={18} />
          </button>
          <h2>Forgot Password</h2>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              type="email"
              placeholder="youremail@mail.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
                if (statusMessage) setStatusMessage('');
              }}
              autoComplete="email"
              required
            />
          </div>

          {formError && (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          )}

          {statusMessage && (
            <p className="auth-status" role="status">
              {statusMessage}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-md"
            disabled={submitting}
          >
            {submitting ? 'Sending...' : 'Get Code'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ForgotPassword;
