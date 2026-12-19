import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OtpModal from './OtpModal';
import ForgotPasswordModal from './ForgotPasswordModal';
import {
  AuthShell, Alert, Field, PasswordInput, GoogleIcon, Spinner, INPUT, BTN_PRIMARY, BTN_SECONDARY,
} from './ui';

const Login = () => {
  const navigate = useNavigate();
  const { login, verifyOtp, resendOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP flow state (for unverified accounts)
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');

  // Forgot password modal state
  const [forgotModalOpen, setForgotModalOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      navigate('/dashboard');
    } else if (result.requires_otp) {
      // Account exists but not verified — open OTP modal.
      setPendingEmail(result.email || email);
      setOtpModalOpen(true);
    } else {
      setError(result.error || 'Login failed');
    }
  };

  const handleGoogleLogin = () => {
    alert('Google Sign-In coming soon!');
  };

  const handleVerify = async (otpString) => {
    return await verifyOtp(pendingEmail, otpString, 'signup');
  };

  const handleResend = async () => {
    return await resendOtp(pendingEmail, 'signup');
  };

  const handleOtpSuccess = () => {
    setOtpModalOpen(false);
    navigate('/dashboard');
  };

  const handleOtpClose = () => {
    setOtpModalOpen(false);
  };

  return (
    <>
    <AuthShell
      asideTitle="Pick up where you left off."
      asideText="Your roadmap, streak and next quiz are waiting for you."
    >
      <h1 className="font-display text-4xl font-extrabold tracking-tighter text-ink">Welcome back</h1>
      <p className="mt-2 text-ink-muted">Sign in to continue your learning journey</p>

      {error && <Alert className="mt-6">{error}</Alert>}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <Field label="Email Address" htmlFor="login-email">
          <input
            id="login-email"
            type="text"
            autoComplete="username"
            className={INPUT}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field label="Password" htmlFor="login-password">
          <PasswordInput
            id="login-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            show={showPassword}
            onToggle={() => setShowPassword(!showPassword)}
            autoComplete="current-password"
            required
          />
        </Field>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setForgotModalOpen(true)}
            className="rounded-full px-2 py-1 text-sm font-bold text-electric transition-all duration-200 hover:bg-electric-soft active:scale-95"
          >
            Forgot Password?
          </button>
        </div>

        <button type="submit" disabled={loading} className={`${BTN_PRIMARY} w-full`}>
          {loading ? (
            <>
              <Spinner tone="border-white" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      <div className="my-7 flex items-center gap-4">
        <span className="h-px flex-1 bg-black/[0.08]" />
        <span className="text-xs font-bold text-ink-muted">OR</span>
        <span className="h-px flex-1 bg-black/[0.08]" />
      </div>

      <button type="button" onClick={handleGoogleLogin} className={`${BTN_SECONDARY} w-full py-3.5`}>
        <GoogleIcon />
        Continue with Google
      </button>

      <p className="mt-8 text-center text-ink-muted">
        Don't have an account?{' '}
        <Link
          to="/signup"
          className="font-bold text-coral transition-colors duration-200 hover:text-coral-dark hover:underline"
        >
          Sign Up
        </Link>
      </p>
    </AuthShell>

    {/* Modals live outside the animated shell so position: fixed works correctly */}
    <OtpModal
      open={otpModalOpen}
      email={pendingEmail}
      purpose="signup"
      onVerify={handleVerify}
      onResend={handleResend}
      onClose={handleOtpClose}
      onSuccess={handleOtpSuccess}
    />

    <ForgotPasswordModal
      open={forgotModalOpen}
      onClose={() => setForgotModalOpen(false)}
    />
    </>
  );
};

export default Login;