'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Check,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { cn } from '@/utils/formatters';
import { Logo } from '@/components/Logo';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'signup';
  onClose: () => void;
}

type AuthMode = 'login' | 'signup' | 'owner-pin';

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ownerUserId, setOwnerUserId] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [pin, setPin] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setLoading(false);
      setSubmitted(false);
      setPin('');
      setOwnerUserId('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed.');
      }

      if (data.requiresPin) {
        setOwnerUserId(String(data.userId));
        setMode('owner-pin');
        setPin('');
        return;
      }

      setSubmitted(true);

      setTimeout(() => {
        onClose();
        window.location.href = '/';
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to log in.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOwnerPin = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/verify-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: ownerUserId,
          pin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'PIN verification failed.');
      }

      setSubmitted(true);

      setTimeout(() => {
        onClose();
        window.location.href = '/admin';
      }, 700);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to verify PIN.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Account creation failed.');
      }

      setSubmitted(true);

      setTimeout(() => {
        onClose();
        window.location.href = '/';
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create account.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'owner-pin') {
      await handleOwnerPin();
      return;
    }

    if (mode === 'login') {
      await handleLogin();
      return;
    }

    await handleSignup();
  };

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setError('');
    setSubmitted(false);
    setLoading(false);
    setPin('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!loading) onClose();
        }}
      />

      <div className="relative w-full max-w-md bg-[#FFF8E7] dark:bg-[#12180F] rounded-3xl border border-[#6B8E23]/30 shadow-2xl overflow-hidden z-10 p-6 sm:p-8">

        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-[#2B2B2B] dark:hover:text-[#FFF8E7] disabled:opacity-40"
        >
          <X className="w-5 h-5" />
        </button>

        {/* OWNER PIN BACK BUTTON */}
        {mode === 'owner-pin' && (
          <button
            type="button"
            onClick={() => {
              if (!loading) {
                setMode('login');
                setError('');
                setPin('');
              }
            }}
            className="absolute top-4 left-4 p-2 rounded-full text-gray-400 hover:text-[#2B2B2B] dark:hover:text-[#FFF8E7]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}

        {/* LOGO & TITLE */}
        <div className="text-center space-y-3 mb-6">
          <div className="flex justify-center">
            <Logo size="lg" />
          </div>

          <h3 className="text-2xl font-extrabold text-[#2B2B2B] dark:text-[#FFF8E7]">
            {mode === 'owner-pin'
              ? 'Owner Verification'
              : mode === 'login'
                ? 'Welcome Back to GudPals'
                : 'Create Your GudPals Account'}
          </h3>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            {mode === 'owner-pin'
              ? 'Enter your security PIN to access the admin panel.'
              : mode === 'login'
                ? 'Enter your details to access your bookings and saved experiences.'
                : 'Join thousands of members discovering the best events near them.'}
          </p>
        </div>

        {/* LOGIN / SIGNUP TABS */}
        {mode !== 'owner-pin' && (
          <div className="grid grid-cols-2 p-1 rounded-full bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={cn(
                'py-2 rounded-full text-xs font-bold transition-all',
                mode === 'login'
                  ? 'bg-[#2E7D32] text-white shadow-md shadow-[#2E7D32]/20'
                  : 'text-gray-600 dark:text-gray-400 hover:text-[#F28C28]'
              )}
            >
              Log In
            </button>

            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={cn(
                'py-2 rounded-full text-xs font-bold transition-all',
                mode === 'signup'
                  ? 'bg-[#2E7D32] text-white shadow-md shadow-[#2E7D32]/20'
                  : 'text-gray-600 dark:text-gray-400 hover:text-[#F28C28]'
              )}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* SUCCESS STATE */}
        {submitted ? (
          <div className="py-8 text-center space-y-3 animate-fade-in">
            <div className="w-14 h-14 rounded-full bg-[#2E7D32]/20 text-[#2E7D32] flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>

            <h4 className="font-extrabold text-lg text-[#2B2B2B] dark:text-[#FFF8E7]">
              {mode === 'owner-pin'
                ? 'Owner Login Successful!'
                : mode === 'login'
                  ? 'Successfully Logged In!'
                  : 'Account Created Successfully!'}
            </h4>

            <p className="text-xs text-gray-500">
              {mode === 'owner-pin'
                ? 'Opening the admin panel...'
                : 'Redirecting to GudPals...'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* ERROR */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {/* OWNER PIN */}
            {mode === 'owner-pin' ? (
              <>
                <div className="rounded-xl bg-[#2E7D32]/10 p-4 text-center">
                  <ShieldCheck className="w-8 h-8 text-[#2E7D32] mx-auto mb-2" />

                  <p className="text-xs font-semibold text-[#2B2B2B] dark:text-[#FFF8E7]">
                    Two-factor verification required
                  </p>

                  <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                    Your password was verified. Enter your 4 or 6 digit PIN.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#6B8E23] block mb-1">
                    Security PIN
                  </label>

                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={pin}
                    onChange={(e) =>
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="Enter PIN"
                    className="w-full px-4 py-3 rounded-xl bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 text-center text-lg tracking-[0.5em] font-bold text-[#2B2B2B] dark:text-[#FFF8E7] focus:outline-none focus:border-[#2E7D32]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !/^\d{4}$|^\d{6}$/.test(pin)}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2E7D32] to-[#6B8E23] text-white font-extrabold text-xs shadow-md shadow-[#2E7D32]/30 hover:from-[#246528] hover:to-[#57741c] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Verifying PIN...' : 'Verify PIN & Open Admin'}
                </button>
              </>
            ) : (
              <>
                {/* FULL NAME */}
                {mode === 'signup' && (
                  <div>
                    <label className="text-xs font-bold text-[#6B8E23] block mb-1">
                      Full Name
                    </label>

                    <div className="relative flex items-center">
                      <User className="w-4 h-4 text-gray-400 absolute left-3.5" />

                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            name: e.target.value,
                          })
                        }
                        placeholder="John Doe"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 text-xs font-medium text-[#2B2B2B] dark:text-[#FFF8E7] focus:outline-none focus:border-[#2E7D32]"
                      />
                    </div>
                  </div>
                )}

                {/* EMAIL */}
                <div>
                  <label className="text-xs font-bold text-[#6B8E23] block mb-1">
                    Email Address
                  </label>

                  <div className="relative flex items-center">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5" />

                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          email: e.target.value,
                        })
                      }
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 text-xs font-medium text-[#2B2B2B] dark:text-[#FFF8E7] focus:outline-none focus:border-[#2E7D32]"
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div>
                  <label className="text-xs font-bold text-[#6B8E23] block mb-1">
                    Password
                  </label>

                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5" />

                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          password: e.target.value,
                        })
                      }
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 text-xs font-medium text-[#2B2B2B] dark:text-[#FFF8E7] focus:outline-none focus:border-[#2E7D32]"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 text-gray-400 hover:text-gray-700"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2E7D32] to-[#6B8E23] text-white font-extrabold text-xs shadow-md shadow-[#2E7D32]/30 hover:from-[#246528] hover:to-[#57741c] transition-all hover:scale-[1.01] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading
                    ? mode === 'login'
                      ? 'Logging in...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? 'Log In to GudPals'
                      : 'Create Free Account'}
                </button>

                {/* SOCIAL AUTH */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#6B8E23]/30" />
                  </div>

                  <div className="relative flex justify-center text-[10px] uppercase font-bold text-[#6B8E23]">
                    <span className="bg-[#FFF8E7] dark:bg-[#12180F] px-2">
                      Or continue with
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled
                    className="py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 text-xs font-semibold text-gray-400 flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    disabled
                    className="py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#1A2316] border border-[#6B8E23]/30 text-xs font-semibold text-gray-400 flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span>Apple</span>
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}