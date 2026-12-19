import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import OtpModal from './OtpModal';
import {
  AuthShell, Alert, Field, PasswordInput, GoogleIcon, Spinner, INPUT, BTN_PRIMARY, BTN_SECONDARY,
} from './ui';

const Signup = () => {
  const navigate = useNavigate();
  const { signup, verifyOtp, resendOtp } = useAuth();
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // State for the OTP step
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...signupData } = formData;
      const result = await signup(signupData);

      if (result.success) {
        if (result.requires_otp) {
          // Do NOT navigate — open OTP modal instead.
          setPendingEmail(result.email || formData.email);
          setOtpModalOpen(true);
        } else {
          // Fallback: if backend ever returns a token path in future.
          navigate('/dashboard');
        }
      } else {
        setError(result.error || 'Signup failed. Please try again.');
      }
    } catch (err) {
      setError('Network error. Make sure backend is running.');
      console.error('Signup error:', err);
    } finally {
      setLoading(false);
    }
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
        asideTitle="Your plan starts here."
        asideText="Create an account, describe your goal, and get a day-by-day roadmap built around your pace."
      >
        <h1 className="font-display text-4xl font-extrabold tracking-tighter text-ink">Create account</h1>
        <p className="mt-2 text-ink-muted">Start your personalized learning journey</p>

        {error && <Alert className="mt-6">{error}</Alert>}

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <Field label="Full Name" htmlFor="signup-full-name">
            <input
              id="signup-full-name"
              name="full_name"
              autoComplete="name"
              className={INPUT}
              value={formData.full_name}
              onChange={handleChange}
            />
          </Field>

          <Field label="Username" htmlFor="signup-username">
            <input
              id="signup-username"
              name="username"
              autoComplete="username"
              className={INPUT}
              value={formData.username}
              onChange={handleChange}
              required
            />
          </Field>

          <Field label="Email Address" htmlFor="signup-email">
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              className={INPUT}
              value={formData.email}
              onChange={handleChange}
              required
            />
          </Field>

          <Field label="Password" htmlFor="signup-password" hint="At least 6 characters.">
            <PasswordInput
              id="signup-password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              show={showPassword}
              onToggle={() => setShowPassword(!showPassword)}
              autoComplete="new-password"
              required
            />
          </Field>

          <Field label="Confirm Password" htmlFor="signup-confirm-password">
            <input
              id="signup-confirm-password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={INPUT}
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </Field>

          <button type="submit" disabled={loading} className={`${BTN_PRIMARY} mt-2 w-full`}>
            {loading ? (
              <>
                <Spinner tone="border-white" />
                Creating Account...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="my-7 flex items-center gap-4">
          <span className="h-px flex-1 bg-black/[0.08]" />
          <span className="text-xs font-bold text-ink-muted">OR</span>
          <span className="h-px flex-1 bg-black/[0.08]" />
        </div>

        <button type="button" className={`${BTN_SECONDARY} w-full py-3.5`}>
          <GoogleIcon />
          Continue with Google
        </button>

        <p className="mt-8 text-center text-ink-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-coral transition-colors duration-200 hover:text-coral-dark hover:underline"
          >
            Sign In
          </Link>
        </p>
      </AuthShell>

      {/* Modal lives outside the animated shell so position: fixed works correctly */}
      <OtpModal
        open={otpModalOpen}
        email={pendingEmail}
        purpose="signup"
        onVerify={handleVerify}
        onResend={handleResend}
        onClose={handleOtpClose}
        onSuccess={handleOtpSuccess}
      />
    </>
  );
};

export default Signup;