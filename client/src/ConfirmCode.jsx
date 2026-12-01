import { useRef, useState } from 'react';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { apiRequest } from './lib/api.js';

const CODE_LENGTH = 4;

function ConfirmCode({
  email = '',
  devCode = '',
  onBackToForgotPassword,
  onCodeConfirmed,
  onResendCode
}) {
  const [digits, setDigits] = useState(() => Array(CODE_LENGTH).fill(''));
  const [formError, setFormError] = useState('');
  const [resentNotice, setResentNotice] = useState('');
  const [activeDevCode, setActiveDevCode] = useState(devCode);
  const [submitting, setSubmitting] = useState(false);
  const inputRefs = useRef([]);

  const focusBox = (index) => {
    inputRefs.current[index]?.focus();
  };

  const handleDigitChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, '');
    if (formError) setFormError('');
    if (resentNotice) setResentNotice('');

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1 && digits[index]) {
      const nextDigit =
        cleaned.replace(digits[index], '').slice(-1) || cleaned.slice(-1);
      setDigits((prev) => {
        const next = [...prev];
        next[index] = nextDigit;
        return next;
      });
      if (index < CODE_LENGTH - 1) {
        focusBox(index + 1);
      }
      return;
    }

    if (cleaned.length > 1) {
      const pastedDigits = cleaned.slice(0, CODE_LENGTH).split('');
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < CODE_LENGTH; i += 1) {
          next[i] = pastedDigits[i] || '';
        }
        return next;
      });
      const nextIndex = Math.min(pastedDigits.length, CODE_LENGTH - 1);
      focusBox(nextIndex);
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < CODE_LENGTH - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        e.preventDefault();
        const prevIndex = index - 1;
        setDigits((prev) => {
          const next = [...prev];
          next[prevIndex] = '';
          return next;
        });
        focusBox(prevIndex);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = digits.join('');

    if (code.length < CODE_LENGTH) {
      setFormError(`Please enter all ${CODE_LENGTH} digits.`);
      return;
    }

    setFormError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/auth/verify-code', {
        method: 'POST',
        body: { email, code }
      });
      setSubmitting(false);
      onCodeConfirmed?.({
        code,
        email,
        resetToken: res?.resetToken
      });
    } catch (err) {
      setFormError(err?.message || 'Invalid or expired verification code.');
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setFormError('');
    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email }
      });
      if (res?.devCode) {
        setActiveDevCode(res.devCode);
      }
      setResentNotice(`A new code was sent to ${email}.`);
      onResendCode?.({ email });
    } catch (err) {
      setFormError(err?.message || 'Unable to resend code.');
    }
  };

  return (
    <div className="app auth-app">
      <div className="auth-top">
        <div className="auth-header">
          <button
            type="button"
            className="btn btn-ghost icon icon-sm"
            aria-label="Back to forgot password"
            onClick={onBackToForgotPassword}
          >
            <ArrowLeftIcon size={18} />
          </button>
          <h2>Confirm code</h2>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <div className="code-input-row">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  aria-label={`Digit ${index + 1}`}
                  className="code-input-box"
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                />
              ))}
            </div>
            <p className="code-hint">
              Input the code sent to your email <strong>{email}</strong>
              {activeDevCode ? ` (Dev code: ${activeDevCode})` : ''}
            </p>
          </div>

          {formError && (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          )}

          {resentNotice && (
            <p className="auth-status" role="status">
              {resentNotice}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-md"
            disabled={submitting}
          >
            {submitting ? 'Verifying...' : 'Confirm code'}
          </button>
        </form>

        <p className="auth-footer-link">
          Didn’t get a code?{' '}
          <button
            type="button"
            className="auth-inline-btn"
            onClick={handleResend}
          >
            Resend
          </button>
        </p>
      </div>
    </div>
  );
}

export default ConfirmCode;
