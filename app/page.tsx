'use client';

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

export default function Home() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-lg border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <span className="text-2xl font-bold text-white">Global Hound</span>
              {/* Navigation Links */}
              <div className="hidden md:flex items-center gap-6">
                <Link
                  href="/plans"
                  className="text-gray-300 hover:text-white transition-colors"
                >
                  Plans & Pricing
                </Link>
                <Link
                  href="/cars"
                  className="text-gray-300 hover:text-white transition-colors"
                >
                  Cars
                </Link>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {/* Mobile Plans Link */}
              <Link
                href="/plans"
                className="md:hidden text-gray-300 hover:text-white transition-colors"
              >
                Plans
              </Link>
              <Link
                href="/cars"
                className="md:hidden text-gray-300 hover:text-white transition-colors"
              >
                Cars
              </Link>
              {isLoading ? (
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500"></div>
              ) : isAuthenticated ? (
                <>
                  <Link
                    href="/account"
                    className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors"
                  >
                    {user?.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.display_name || user.email}
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                        {user?.display_name?.charAt(0) || user?.email.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span>{user?.display_name || user?.first_name || 'My Account'}</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="px-4 py-2 text-sm text-red-400 hover:text-red-300 transition-colors"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-20">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
              Welcome to{" "}
              <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Global Hound
              </span>
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
              A comprehensive platform to manage your projects and achieve your goals with ease and efficiency
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/account"
                    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-xl transition-all duration-200 text-lg"
                  >
                    Go to Dashboard
                  </Link>
                  <Link
                    href="/plans"
                    className="px-8 py-4 bg-gray-700/50 hover:bg-gray-700 text-white font-medium rounded-xl transition-all duration-200 text-lg border border-gray-600"
                  >
                    View Plans
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium rounded-xl transition-all duration-200 text-lg"
                  >
                    Get Started for Free
                  </Link>
                  <Link
                    href="/login"
                    className="px-8 py-4 bg-gray-700/50 hover:bg-gray-700 text-white font-medium rounded-xl transition-all duration-200 text-lg border border-gray-600"
                  >
                    Have an account? Login
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mt-16">
            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700 hover:border-blue-500/50 transition-colors">
              <div className="w-14 h-14 bg-blue-600/20 rounded-xl flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">High Security</h3>
              <p className="text-gray-400">Advanced protection for your data with top-tier encryption</p>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700 hover:border-purple-500/50 transition-colors">
              <div className="w-14 h-14 bg-purple-600/20 rounded-xl flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Ultra Fast</h3>
              <p className="text-gray-400">Fast and reliable performance for a smooth experience</p>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-8 border border-gray-700 hover:border-green-500/50 transition-colors">
              <div className="w-14 h-14 bg-green-600/20 rounded-xl flex items-center justify-center mb-6">
                <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Full Customization</h3>
              <p className="text-gray-400">Extensive customization options to suit your needs</p>
            </div>
          </div>

          {/* Pricing CTA */}
          <div className="mt-16 text-center bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-2xl p-8 border border-blue-500/20">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Start Your Journey With Us Today
            </h2>
            <p className="text-gray-400 mb-6 max-w-xl mx-auto">
              Choose the plan that suits your needs and enjoy all the features
            </p>
            <Link
              href="/plans"
              className="inline-block px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium rounded-xl transition-all duration-200 text-lg"
            >
              View All Plans & Pricing
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-400">
          <p>&copy; 2026 Global Hound. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
