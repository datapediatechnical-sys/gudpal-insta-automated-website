'use client';

import { useEffect, useState } from 'react';
import {
  User,
  Mail,
  Lock,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';

export default function AdminSettingsPage() {
  const [message, setMessage] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOwnerSettings() {
        try {
        const response = await fetch('/api/admin/settings', {
            cache: 'no-store',
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Unable to load owner settings.');
        }

        setOwnerName(data.owner.name);
        setOwnerEmail(data.owner.email);
        } catch (error) {
        console.error('Failed to load owner settings:', error);
        setMessage('Unable to load owner information.');
        } finally {
        setLoading(false);
        }
    }

    loadOwnerSettings();
    }, []);



  return (
    <div className="min-h-screen bg-[#f5f6f1] px-4 py-6 text-[#1b2118] md:px-8 md:py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-sm text-gray-500">Admin / Settings</p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            Owner Settings
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage your owner account and security credentials.
          </p>
        </div>

        {message && (
          <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e7efd8] text-[#25391b]">
              <User size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold">Owner Information</h2>
              <p className="mt-1 text-sm text-gray-500">
                Update the name and owner login ID.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Owner Name
              </label>

              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Enter owner name"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Owner ID / Email
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="Enter owner email"
                  className="w-full rounded-xl border border-gray-300 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={async () => {
                setMessage('');

                const currentPassword = window.prompt(
                'Enter your current password:'
                );

                if (currentPassword === null) {
                return;
                }

                const currentPin = window.prompt(
                'Enter your current 6-digit PIN:'
                );

                if (currentPin === null) {
                return;
                }

                try {
                setLoading(true);

                const response = await fetch('/api/admin/settings/owner', {
                    method: 'PATCH',
                    headers: {
                    'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                    name: ownerName,
                    email: ownerEmail,
                    currentPassword,
                    currentPin,
                    }),
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                    data.error || 'Unable to update owner information.'
                    );
                }

                setOwnerName(data.owner.name);
                setOwnerEmail(data.owner.email);
                setMessage('Owner information updated successfully.');
                } catch (error) {
                console.error('Owner information update error:', error);
                setMessage(
                    error instanceof Error
                    ? error.message
                    : 'Unable to update owner information.'
                );
                } finally {
                setLoading(false);
                }
            }}
            className="mt-6 rounded-xl bg-[#25391b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#344b25] disabled:cursor-not-allowed disabled:opacity-50"
            >
            {loading ? 'Updating...' : 'Update Owner Information'}
            </button>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e7efd8] text-[#25391b]">
              <Lock size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold">Change Password</h2>
              <p className="mt-1 text-sm text-gray-500">
                Change the password used to access the owner account.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Current Password
              </label>

              <input
                type="password"
                placeholder="Enter current password"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  New Password
                </label>

                <input
                  type="password"
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Confirm New Password
                </label>

                <input
                  type="password"
                  placeholder="Confirm new password"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={async () => {
                setMessage('');

                const currentPassword = window.prompt(
                'Enter your current password:'
                );

                if (currentPassword === null) {
                return;
                }

                const newPassword = window.prompt(
                'Enter your new password (minimum 8 characters):'
                );

                if (newPassword === null) {
                return;
                }

                const confirmPassword = window.prompt(
                'Confirm your new password:'
                );

                if (confirmPassword === null) {
                return;
                }

                try {
                setLoading(true);

                const response = await fetch('/api/admin/settings/password', {
                    method: 'PATCH',
                    headers: {
                    'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                    currentPassword,
                    newPassword,
                    confirmPassword,
                    }),
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                    data.error || 'Unable to change password.'
                    );
                }

                setMessage('Password changed successfully.');
                } catch (error) {
                console.error('Password change error:', error);
                setMessage(
                    error instanceof Error
                    ? error.message
                    : 'Unable to change password.'
                );
                } finally {
                setLoading(false);
                }
            }}
            className="rounded-xl bg-[#25391b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#344b25] disabled:cursor-not-allowed disabled:opacity-50"
            >
            {loading ? 'Updating...' : 'Change Password'}
            </button>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e7efd8] text-[#25391b]">
              <KeyRound size={20} />
            </div>

            <div>
              <h2 className="text-lg font-bold">Change Security PIN</h2>
              <p className="mt-1 text-sm text-gray-500">
                Change the 6-digit PIN required for owner verification.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Current PIN
              </label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit PIN"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                New PIN
              </label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit PIN"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Confirm New PIN
              </label>

              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit PIN"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-[#25391b] focus:ring-2 focus:ring-[#25391b]/10"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={async () => {
                setMessage('');

                const currentPin = window.prompt(
                'Enter your current 6-digit PIN:'
                );

                if (currentPin === null) {
                return;
                }

                const newPin = window.prompt(
                'Enter your new 6-digit PIN:'
                );

                if (newPin === null) {
                return;
                }

                const confirmPin = window.prompt(
                'Confirm your new 6-digit PIN:'
                );

                if (confirmPin === null) {
                return;
                }

                try {
                setLoading(true);

                const response = await fetch('/api/admin/settings/pin', {
                    method: 'PATCH',
                    headers: {
                    'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                    currentPin,
                    newPin,
                    confirmPin,
                    }),
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                    data.error || 'Unable to change PIN.'
                    );
                }

                setMessage('PIN changed successfully.');
                } catch (error) {
                console.error('PIN change error:', error);
                setMessage(
                    error instanceof Error
                    ? error.message
                    : 'Unable to change PIN.'
                );
                } finally {
                setLoading(false);
                }
            }}
            className="rounded-xl bg-[#25391b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#344b25] disabled:cursor-not-allowed disabled:opacity-50"
            >
            {loading ? 'Updating...' : 'Change Security PIN'}
            </button>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 md:p-6">
          <div className="flex gap-4">
            <ShieldCheck className="mt-0.5 shrink-0 text-amber-700" size={22} />

            <div>
              <h2 className="font-bold text-amber-900">
                Security verification
              </h2>

              <p className="mt-1 text-sm leading-6 text-amber-800">
                Changes to owner information will require your current
                password and 6-digit PIN. Password and PIN changes will
                require the existing credential before the new one can be
                saved.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}