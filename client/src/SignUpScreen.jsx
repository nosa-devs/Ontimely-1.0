import { useState } from 'react';
import {
    AppleLogoIcon,
    ArrowLeftIcon,
    CheckIcon,
    EyeSlashIcon,
    EyeIcon,
    GoogleLogoIcon,
    XIcon
} from '@phosphor-icons/react';
import { supabase } from './lib/supabase';

function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function SignUpScreen({ onBackToWelcome, onSwitchToSignIn, onSignUpSuccess }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordFocused, setPasswordFocused] = useState(false);
    const [formError, setFormError] = useState('');
    const [infoMessage, setInfoMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const showPasswordRules = passwordFocused || password.length > 0;
    const passwordsMismatch =
        confirmPassword.length > 0 && password !== confirmPassword;

    const rules = [
        {
            id: 'length',
            label: '8 characters',
            met: password.length >= 8
        },
        {
            id: 'uppercase',
            label: '1 uppercase',
            met: /[A-Z]/.test(password)
        },
        {
            id: 'symbol',
            label: '1 symbol',
            met: /[^A-Za-z0-9]/.test(password)
        }
    ];

    const allRulesMet = rules.every((rule) => rule.met);

    const handleSubmit = async (e) => {
        e.preventDefault();

        const trimmedName = name.trim();
        const trimmedEmail = email.trim();

        if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
            setFormError('All fields are required.');
            return;
        }

        if (!isValidEmail(trimmedEmail)) {
            setFormError('Please enter a valid email address.');
            return;
        }

        if (!allRulesMet) {
            setFormError('Password does not meet all requirements.');
            return;
        }

        if (password !== confirmPassword) {
            setFormError('Passwords do not match.');
            return;
        }

        setFormError('');
        setInfoMessage('');
        setSubmitting(true);

        const { data, error: signUpError } = await supabase.auth.signUp({
            email: trimmedEmail,
            password,
            options: {
                data: {
                    name: trimmedName
                }
            }
        });

        if (signUpError) {
            setFormError(signUpError.message);
            setSubmitting(false);
            return;
        }

        const authUser = data?.user;

        if (authUser && data?.session) {
            const { error: profileError } = await supabase
                .from('profiles')
                .upsert({
                    id: authUser.id,
                    name: trimmedName,
                    email: trimmedEmail
                });

            if (profileError) {
                setFormError(profileError.message);
                setSubmitting(false);
                return;
            }
        } else if (authUser && !data?.session) {
            setInfoMessage(
                'Account created. Check your email to confirm your address before signing in.'
            );
            setSubmitting(false);
            return;
        }

        setSubmitting(false);
        onSignUpSuccess?.({
            id: authUser?.id,
            name: trimmedName,
            email: trimmedEmail
        });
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
                    <h2>Sign Up</h2>
                </div>

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <div className="auth-field">
                        <label htmlFor="signup-name">Name</label>
                        <input
                            id="signup-name"
                            type="text"
                            placeholder="John Doe"
                            value={name}
                            onChange={(e) => {
                                setName(e.target.value);
                                if (formError) setFormError('');
                            }}
                            autoComplete="name"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="signup-email">Email</label>
                        <input
                            id="signup-email"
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
                        <label htmlFor="signup-password">Password</label>
                        <div className="auth-input-wrap">
                            <input
                                id="signup-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onFocus={() => setPasswordFocused(true)}
                                onBlur={() => setPasswordFocused(false)}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (formError) setFormError('');
                                }}
                                autoComplete="new-password"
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

                        {showPasswordRules && (
                            <div className="password-rules" aria-live="polite">
                                {rules.map((rule) => (
                                    <span
                                        key={rule.id}
                                        className={`password-rule ${rule.met ? 'is-met' : 'is-unmet'}`}
                                    >
                                        {rule.met ? (
                                            <CheckIcon size={13} />
                                        ) : (
                                            <XIcon size={13} />
                                        )}
                                        <span>{rule.label}</span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="auth-field">
                        <label htmlFor="signup-confirm-password">Confirm Password</label>
                        <div className="auth-input-wrap">
                            <input
                                id="signup-confirm-password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    if (formError) setFormError('');
                                }}
                                autoComplete="new-password"
                                required
                            />
                            <button
                                type="button"
                                className="auth-eye-btn"
                                aria-label={
                                    showConfirmPassword
                                        ? 'Hide confirm password'
                                        : 'Show confirm password'
                                }
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                            >
                                {showConfirmPassword ? (
                                    <EyeIcon size={18} />
                                ) : (
                                    <EyeSlashIcon size={18} />
                                )}
                            </button>
                        </div>

                        {passwordsMismatch && (
                            <span className="auth-field-warning" role="status">
                                Passwords do not match
                            </span>
                        )}
                    </div>

                    {formError && (
                        <p className="auth-error" role="alert">
                            {formError}
                        </p>
                    )}

                    {infoMessage && (
                        <p className="auth-info" role="status">
                            {infoMessage}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary btn-md"
                        disabled={submitting}
                    >
                        {submitting ? 'Creating Account...' : 'Create Account'}
                    </button>

                    <div className="auth-divider">
                        <span>Or continue with</span>
                    </div>

                    <div className="oauth-row">
                        <button type="button" className="btn btn-ghost oauth-btn">
                            <GoogleLogoIcon size={18} />
                            <span>Google</span>
                        </button>

                        <button type="button" className="btn btn-secondary btn-md oauth-btn">
                            <AppleLogoIcon size={18} />
                            <span>Apple</span>
                        </button>
                    </div>
                </form>

                <p className="auth-footer-link">
                    Already have an Account?{' '}
                    <button
                        type="button"
                        className="auth-inline-btn"
                        onClick={onSwitchToSignIn}
                    >
                        Sign In.
                    </button>
                </p>
            </div>
        </div>
    );
}

export default SignUpScreen;