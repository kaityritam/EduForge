import React, { useState, useRef, useEffect } from 'react';
import { Modal, Alert, Spinner, BTN_PRIMARY, BTN_GHOST } from './ui';

/**
 * Props:
 *   open        - boolean, controls dialog visibility
 *   email       - string, shown in the title and sent to resend endpoint
 *   purpose     - "signup" | "forgot_password"
 *   onVerify    - async (otpString) => ({ success, error? })
 *   onResend    - async () => ({ success, error? })
 *   onClose     - () => void, called when user closes dialog
 *   onSuccess   - () => void, called after onVerify succeeds (optional)
 */
const OtpModal = ({
  open,
  email,
  purpose = 'signup',
  onVerify,
  onResend,
  onClose,
  onSuccess,
}) => {
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const inputsRef = useRef([]);

  // Reset state every time the modal opens fresh.
  useEffect(() => {
    if (open) {
      setOtp(Array(6).fill(''));
      setError('');
      setVerifying(false);
      setResending(false);
      setResendCooldown(0);
      // Focus the first box after the dialog renders.
      setTimeout(() => inputsRef.current[0]?.focus(), 100);
    }
  }, [open]);

  // Tick the resend cooldown down once per second.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const handleChange = (index, value) => {
    // Only allow a single digit.
    if (!/^\d?$/.test(value)) return;
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    setError('');
    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    const next = Array(6).fill('');
    text.split('').forEach((ch, i) => {
      next[i] = ch;
    });
    setOtp(next);
    const focusIdx = Math.min(text.length, 5);
    inputsRef.current[focusIdx]?.focus();
  };

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }
    setVerifying(true);
    setError('');
    const result = await onVerify(otpString);
    setVerifying(false);
    if (result.success) {
      if (onSuccess) onSuccess();
    } else {
      setError(result.error || 'Invalid or expired OTP');
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setError('');
    const result = await onResend();
    setResending(false);
    if (result.success) {
      setResendCooldown(30);
      setOtp(Array(6).fill(''));
      inputsRef.current[0]?.focus();
    } else {
      setError(result.error || 'Could not resend OTP');
    }
  };

  const handleClose = () => {
    if (verifying || resending) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Verify Your Email"
      footer={
        <>
          <button type="button" onClick={handleClose} disabled={verifying || resending} className={BTN_GHOST}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying || otp.join('').length !== 6}
            className={`${BTN_PRIMARY} !px-6 !py-2.5 !text-sm`}
          >
            {verifying ? (
              <>
                <Spinner tone="border-white" />
                Verifying...
              </>
            ) : (
              'Verify'
            )}
          </button>
        </>
      }
    >
      <p className="mb-5 text-sm leading-relaxed text-ink-muted">
        Enter the 6-digit code sent to <strong className="text-ink">{email}</strong>
      </p>

      {error && <Alert className="mb-4">{error}</Alert>}

      <div className="mb-5 flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
        {otp.map((digit, index) => (
          <input
            key={index}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            ref={(el) => (inputsRef.current[index] = el)}
            maxLength={1}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${index + 1}`}
            disabled={verifying}
            className={`h-14 w-11 rounded-2xl border bg-white text-center font-display text-2xl font-extrabold text-ink shadow-sm transition-all duration-200 focus:-translate-y-0.5 focus:border-coral focus:outline-none focus:ring-4 focus:ring-coral/20 disabled:bg-surface sm:w-12 ${
              digit ? 'border-ink/30' : 'border-black/10'
            }`}
          />
        ))}
      </div>

      <div className="text-center">
        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown > 0 || resending || verifying}
          className="rounded-full px-4 py-2 text-sm font-bold text-electric transition-all duration-200 hover:bg-electric-soft active:scale-95 disabled:pointer-events-none disabled:text-ink-muted"
        >
          {resending
            ? 'Sending...'
            : resendCooldown > 0
            ? `Resend in ${resendCooldown}s`
            : 'Resend OTP'}
        </button>
      </div>
    </Modal>
  );
};

export default OtpModal;