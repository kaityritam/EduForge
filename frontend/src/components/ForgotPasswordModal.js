import React, { useState, useRef, useEffect } from 'react';
import api from '../utils/api';
import { Modal, Alert, Field, PasswordInput, Spinner, INPUT, BTN_PRIMARY, BTN_GHOST } from './ui';

const ForgotPasswordModal = ({ open, onClose }) => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputsRef = useRef([]);

  // Reset everything each time the dialog opens.
  useEffect(() => {
    if (open) {
      setStep(1);
      setEmail('');
      setOtp(Array(6).fill(''));
      setNewPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setError('');
      setSuccess('');
      setSubmitting(false);
    }
  }, [open]);

  const handleSendOtp = async () => {
    setError('');
    if (!email) {
      setError('Please enter your email');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setStep(2);
      setTimeout(() => inputsRef.current[0]?.focus(), 100);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Could not send OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    setError('');
    if (value && index < 5) inputsRef.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleResetPassword = async () => {
    setError('');
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter all 6 digits of the OTP');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', {
        email,
        otp_code: otpString,
        new_password: newPassword,
      });
      setSuccess('Password reset successful. You can now sign in with your new password.');
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Reset failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Forgot Password"
      footer={
        <>
          <button type="button" onClick={handleClose} disabled={submitting} className={BTN_GHOST}>
            Cancel
          </button>
          {step === 1 ? (
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={submitting || !email}
              className={`${BTN_PRIMARY} !px-6 !py-2.5 !text-sm`}
            >
              {submitting ? (
                <>
                  <Spinner tone="border-white" />
                  Sending...
                </>
              ) : (
                'Send Reset OTP'
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleResetPassword}
              disabled={submitting}
              className={`${BTN_PRIMARY} !px-6 !py-2.5 !text-sm`}
            >
              {submitting ? (
                <>
                  <Spinner tone="border-white" />
                  Resetting...
                </>
              ) : (
                'Reset Password'
              )}
            </button>
          )}
        </>
      }
    >
      {/* Step indicator */}
      <div className="mb-5 flex items-center gap-2" aria-hidden="true">
        {[1, 2].map((n) => (
          <span
            key={n}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              step >= n ? 'bg-coral' : 'bg-surface'
            }`}
          />
        ))}
      </div>

      {success && <Alert tone="success" className="mb-4">{success}</Alert>}
      {error && <Alert className="mb-4">{error}</Alert>}

      {step === 1 && (
        <div className="animate-pop-in">
          <p className="mb-4 text-sm leading-relaxed text-ink-muted">
            Enter the email associated with your account. We'll send a 6-digit reset code.
          </p>
          <Field label="Email Address" htmlFor="forgot-email">
            <input
              id="forgot-email"
              type="email"
              className={INPUT}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </Field>
        </div>
      )}

      {step === 2 && (
        <div className="animate-pop-in">
          <p className="mb-5 text-sm leading-relaxed text-ink-muted">
            Enter the code sent to <strong className="text-ink">{email}</strong> and choose a new password.
          </p>

          <div className="mb-5 flex justify-center gap-2 sm:gap-3">
            {otp.map((digit, index) => (
              <input
                key={index}
                value={digit}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                ref={(el) => (inputsRef.current[index] = el)}
                maxLength={1}
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label={`Digit ${index + 1}`}
                disabled={submitting}
                className={`h-14 w-11 rounded-2xl border bg-white text-center font-display text-2xl font-extrabold text-ink shadow-sm transition-all duration-200 focus:-translate-y-0.5 focus:border-coral focus:outline-none focus:ring-4 focus:ring-coral/20 disabled:bg-surface sm:w-12 ${
                  digit ? 'border-ink/30' : 'border-black/10'
                }`}
              />
            ))}
          </div>

          <div className="space-y-4">
            <Field label="New Password" htmlFor="forgot-new-password">
              <PasswordInput
                id="forgot-new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                show={showPassword}
                onToggle={() => setShowPassword(!showPassword)}
                autoComplete="new-password"
                disabled={submitting}
              />
            </Field>
            <Field label="Confirm Password" htmlFor="forgot-confirm-password">
              <input
                id="forgot-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={INPUT}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={submitting}
              />
            </Field>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default ForgotPasswordModal;