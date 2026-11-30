import { useState } from 'react';
import {
    ArrowLeftIcon,
    CheckIcon,
    EyeIcon,
    EyeSlashIcon,
    XIcon
} from '@phosphor-icons/react';

function NewPassword({
    email,
    onBackToConfirmCode,
    onPasswordResetSuccess
}) {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [formError, setFormError] = useState('');

    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!password || !confirmPassword) {
            setFormError('All fields are required.');
            return;
        }

        if (!hasMinLength || !hasUppercase || !hasSymbol) {
            setFormError('Password does not meet all requirements.');
            return;
        }

        if (password !== confirmPassword) {
            setFormError('Passwords do not match.');
            return;
        }

        setFormError('');
        onPasswordResetSuccess?.({ email, password });
    };

    const renderRule = (met, label) => {
        const Icon = met ? CheckIcon : XIcon;
        return (
            <span className={`password-rule ${met ? 'is-met' : 'is-unmet'}`}>
                <Icon size={13} weight="bold" />
                <span>{label}</span>
            </span>
        );
    };

    return (
        <div className="app auth-app">
            <div className="auth-top">
                <div className="auth-header">
                    <button
                        type="button"
                        className="btn btn-ghost icon icon-sm"
                        aria-label="Back to confirm code"
                        onClick={onBackToConfirmCode}
                    >
                        <ArrowLeftIcon size={18} />
                    </button>
                    <h2>New Password</h2>
                </div>

                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                    <div className="auth-field">
                        <label htmlFor="new-password">Password</label>
                        <div className="auth-input-wrap">
                            <input
                                id="new-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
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

                        <div className="password-rules" aria-live="polite">
                            {renderRule(hasMinLength, '8 characters')}
                            {renderRule(hasUppercase, '1 uppercase')}
                            {renderRule(hasSymbol, '1 symbol')}
                        </div>
                    </div>

                    <div className="auth-field">
                        <label htmlFor="confirm-new-password">Confirm Password</label>
                        <div className="auth-input-wrap">
                            <input
                                id="confirm-new-password"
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
                                    showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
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
                        <p className="password-hint">
                            Enter a unique password that you have not used before.
                        </p>
                    </div>

                    {formError && (
                        <p className="auth-error" role="alert">
                            {formError}
                        </p>
                    )}

                    <button type="submit" className="btn btn-primary btn-md">
                        Save Password
                    </button>
                </form>
            </div>
        </div>
    );
}

export default NewPassword;