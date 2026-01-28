'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

export default function PaymentSuccessPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [countdown, setCountdown] = useState(10);
  const hasRedirected = useRef(false);

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  // Countdown and redirect
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLoading, isAuthenticated]);

  // Redirect when countdown ends
  useEffect(() => {
    if (countdown === 0 && !hasRedirected.current) {
      hasRedirected.current = true;
      router.push('/account');
    }
  }, [countdown, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700 text-center">
          {/* Success Icon */}
          <div className="w-20 h-20 mx-auto mb-6 bg-green-500/20 rounded-full flex items-center justify-center">
            <svg
              className="w-12 h-12 text-green-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-white mb-2">
            Payment Successful! 🎉
          </h1>

          {/* Description */}
          <p className="text-gray-400 mb-6">
            Thank you for subscribing! Your account has been activated and you can now enjoy all features.
          </p>

          {/* Subscription Details */}
          <div className="bg-gray-700/30 rounded-xl p-4 mb-6 text-right">
            <h3 className="text-white font-medium mb-3">Subscription Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Invoice Number</span>
                <span className="text-white font-mono">#INV-2026-{Math.random().toString(36).substring(2, 8).toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Start Date</span>
                <span className="text-white">{new Date().toLocaleDateString('en-US')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Status</span>
                <span className="text-green-400">Active</span>
              </div>
            </div>
          </div>

          {/* Next Steps */}
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 mb-6 text-right">
            <h3 className="text-blue-400 font-medium mb-2">Next Steps</h3>
            <ul className="text-gray-400 text-sm space-y-1">
              <li>• Payment receipt has been sent to your email</li>
              <li>• You can manage your subscription from the account page</li>
              <li>• Contact us if you need any assistance</li>
            </ul>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-3">
            <Link
              href="/account"
              className="block w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors"
            >
              Go to My Account
            </Link>
            <Link
              href="/"
              className="block w-full py-3 bg-gray-700/50 hover:bg-gray-700 text-white font-medium rounded-xl transition-colors border border-gray-600"
            >
              Back to Home
            </Link>
          </div>

          {/* Auto redirect notice */}
          <p className="text-gray-500 text-sm mt-4">
            You will be automatically redirected to your account in {countdown} seconds
          </p>
        </div>
      </div>
    </div>
  );
}
