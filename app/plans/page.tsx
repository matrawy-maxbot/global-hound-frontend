'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

// API Base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003/api/v1';

// API data types
interface ApiPrice {
  id: string;
  productId: string;
  productName: string;
  productDescription: string | null;
  active: boolean;
  currency: string;
  unitAmount: number | null;
  unitAmountFormatted: string;
  type: 'one_time' | 'recurring';
  interval: string | null;
  intervalCount: number | null;
  trialPeriodDays: number | null;
  metadata: Record<string, string>;
  nickname: string | null;
  lookupKey: string | null;
  features: string[];
}

// Plan types for display
interface Plan {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  price: number;
  currency: string;
  interval: 'month' | 'year';
  features: string[];
  popular?: boolean;
  stripePriceId: string;
  trialPeriodDays?: number;
}

// Default plans (used as fallback)
const defaultPlans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    nameAr: 'Free',
    description: 'For new users who want to try the platform',
    price: 0,
    currency: 'USD',
    interval: 'month',
    features: [
      'Access to basic features',
      'One project',
      '100 requests per month',
      'Email support',
    ],
    stripePriceId: '',
  },
];

// Transform API data to display format
function transformApiPriceToPlans(prices: ApiPrice[]): Plan[] {
  // Group prices by product
  const productMap = new Map<string, ApiPrice[]>();
  
  prices.forEach(price => {
    if (!productMap.has(price.productId)) {
      productMap.set(price.productId, []);
    }
    productMap.get(price.productId)!.push(price);
  });

  const plans: Plan[] = [];
  
  productMap.forEach((productPrices) => {
    // Get first monthly price
    const monthlyPrice = productPrices.find(p => p.interval === 'month') || productPrices[0];
    
    if (monthlyPrice) {
      // Extract Arabic name from metadata or use English name
      const nameAr = monthlyPrice.metadata?.name_ar || monthlyPrice.productName;
      
      // Extract features from metadata or features
      let features = monthlyPrice.features || [];
      if (features.length === 0 && monthlyPrice.metadata?.features) {
        try {
          features = JSON.parse(monthlyPrice.metadata.features);
        } catch {
          features = [monthlyPrice.metadata.features];
        }
      }
      
      // Get features from metadata in format feature_1, feature_2, etc.
      if (features.length === 0) {
        Object.entries(monthlyPrice.metadata || {}).forEach(([key, value]) => {
          if (key.startsWith('feature_')) {
            features.push(value);
          }
        });
      }

      // If no features, add default features
      if (features.length === 0) {
        features = ['All basic features'];
      }

      const plan: Plan = {
        id: monthlyPrice.productId,
        name: monthlyPrice.productName,
        nameAr: nameAr,
        description: monthlyPrice.productDescription || '',
        price: (monthlyPrice.unitAmount || 0) / 100, // Convert from cents
        currency: monthlyPrice.currency,
        interval: (monthlyPrice.interval as 'month' | 'year') || 'month',
        features: features,
        popular: monthlyPrice.metadata?.popular === 'true',
        stripePriceId: monthlyPrice.id,
        trialPeriodDays: monthlyPrice.trialPeriodDays || undefined,
      };

      plans.push(plan);
    }
  });

  // Sort plans by price
  plans.sort((a, b) => a.price - b.price);

  // Add free plan if not present
  if (!plans.some(p => p.price === 0)) {
    plans.unshift(defaultPlans[0]);
  }

  return plans;
}

export default function PlansPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [billingInterval, setBillingInterval] = useState<'month' | 'year'>('month');
  const [plans, setPlans] = useState<Plan[]>(defaultPlans);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  // Fetch plans from API
  useEffect(() => {
    async function fetchPlans() {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`${API_BASE_URL}/plans/subscription-prices`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch plans');
        }

        const result = await response.json();
        
        if (result.success && result.data) {
          const transformedPlans = transformApiPriceToPlans(result.data);
          setPlans(transformedPlans.length > 0 ? transformedPlans : defaultPlans);
        } else {
          setPlans(defaultPlans);
        }
      } catch (err) {
        console.error('Error fetching plans:', err);
        setError('Failed to fetch plans. Showing default plans.');
        setPlans(defaultPlans);
      } finally {
        setIsLoading(false);
      }
    }

    fetchPlans();
  }, []);

  const handleSelectPlan = (plan: Plan) => {
    if (plan.price === 0 || !plan.stripePriceId) {
      // Free plan doesn't need payment
      if (!isAuthenticated) {
        router.push('/register');
      } else {
        router.push('/account');
      }
      return;
    }

    setSelectedPlan(plan.id);
    
    if (!isAuthenticated) {
      // Save selected plan in localStorage then redirect to register
      localStorage.setItem('selectedPlan', JSON.stringify(plan));
      router.push('/register?redirect=/payment');
    } else {
      // Save plan in localStorage then redirect to payment page
      localStorage.setItem('selectedPlan', JSON.stringify(plan));
      router.push(`/payment?priceId=${plan.stripePriceId}&plan=${plan.id}`);
    }
  };

  const getAnnualPrice = (monthlyPrice: number) => {
    // 20% discount for annual subscription
    return (monthlyPrice * 12 * 0.8).toFixed(2);
  };

  const formatPrice = (price: number, interval: 'month' | 'year') => {
    if (price === 0) return 'Free';
    const displayPrice = interval === 'year' ? getAnnualPrice(price) : price.toFixed(2);
    return `$${displayPrice}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-lg border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-bold text-white">
              Global Hound
            </Link>
            <div className="flex items-center gap-4">
              {isAuthenticated ? (
                <Link
                  href="/account"
                  className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
                >
                  My Account
                </Link>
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

      {/* Main Content */}
      <main className="pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Choose the Right Plan for You
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Start for free and upgrade when you need more features
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-8 p-4 bg-yellow-500/10 border border-yellow-500/50 rounded-lg text-center">
              <p className="text-yellow-400">{error}</p>
            </div>
          )}

          {/* Billing Toggle */}
          <div className="flex items-center justify-center gap-4 mb-12">
            <span className={`text-lg ${billingInterval === 'month' ? 'text-white' : 'text-gray-400'}`}>
              Monthly
            </span>
            <button
              onClick={() => setBillingInterval(billingInterval === 'month' ? 'year' : 'month')}
              className="relative w-16 h-8 bg-gray-700 rounded-full transition-colors"
            >
              <span
                className={`absolute top-1 w-6 h-6 bg-blue-500 rounded-full transition-transform ${
                  billingInterval === 'year' ? 'translate-x-9' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-lg ${billingInterval === 'year' ? 'text-white' : 'text-gray-400'}`}>
              Yearly
              <span className="mr-2 text-sm text-green-400">(Save 20%)</span>
            </span>
          </div>

          {/* Loading State */}
          {isLoading ? (
            <div className="flex justify-center items-center min-h-[400px]">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            </div>
          ) : (
            /* Plans Grid */
            <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${
              plans.length <= 2 ? 'max-w-2xl mx-auto' : 
              plans.length === 3 ? 'lg:grid-cols-3 max-w-5xl mx-auto' : 
              'lg:grid-cols-4'
            }`}>
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border transition-all duration-300 hover:scale-105 ${
                    plan.popular
                      ? 'border-blue-500 ring-2 ring-blue-500/50'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  {/* Popular Badge */}
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-blue-500 text-white text-sm font-medium px-4 py-1 rounded-full">
                        Most Popular
                      </span>
                    </div>
                  )}

                  {/* Trial Badge */}
                  {plan.trialPeriodDays && plan.trialPeriodDays > 0 && (
                    <div className="absolute -top-3 right-4">
                      <span className="bg-green-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                        {plan.trialPeriodDays} day trial
                      </span>
                    </div>
                  )}

                  {/* Plan Header */}
                  <div className="text-center mb-6">
                    <h3 className="text-xl font-bold text-white mb-1">{plan.nameAr}</h3>
                    <p className="text-sm text-gray-400 mb-4 min-h-[40px]">{plan.description}</p>
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="text-4xl font-bold text-white">
                        {formatPrice(plan.price, billingInterval)}
                      </span>
                      {plan.price > 0 && (
                        <span className="text-gray-400">
                          /{billingInterval === 'month' ? 'month' : 'year'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="space-y-3 mb-6 min-h-[180px]">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-3 text-gray-300">
                        <svg
                          className="w-5 h-5 text-green-400 flex-shrink-0"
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
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <button
                    onClick={() => handleSelectPlan(plan)}
                    disabled={authLoading}
                    className={`w-full py-3 rounded-xl font-medium transition-all duration-200 ${
                      plan.popular
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : plan.price === 0
                        ? 'bg-gray-700 hover:bg-gray-600 text-white'
                        : 'bg-gray-700/50 hover:bg-gray-700 text-white border border-gray-600'
                    }`}
                  >
                    {plan.price === 0 ? 'Start for Free' : 'Subscribe Now'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* FAQ Section */}
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-white text-center mb-10">
              Frequently Asked Questions
            </h2>
            <div className="max-w-3xl mx-auto space-y-4">
              {[
                {
                  q: 'Can I change my plan later?',
                  a: 'Yes, you can upgrade or downgrade at any time. The difference will be calculated automatically.',
                },
                {
                  q: 'What payment methods are available?',
                  a: 'We accept credit cards (Visa, Mastercard, Amex) and bank transfers.',
                },
                {
                  q: 'Is there a trial period?',
                  a: 'Yes, all paid plans come with a free 14-day trial period.',
                },
                {
                  q: 'How can I cancel my subscription?',
                  a: 'You can cancel your subscription at any time from your account settings. No additional fees will be charged.',
                },
              ].map((item, index) => (
                <details
                  key={index}
                  className="bg-gray-800/50 rounded-xl border border-gray-700 group"
                >
                  <summary className="flex items-center justify-between p-4 cursor-pointer text-white font-medium">
                    {item.q}
                    <svg
                      className="w-5 h-5 text-gray-400 group-open:rotate-180 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </summary>
                  <p className="px-4 pb-4 text-gray-400">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-400">
          <p>© 2026 Global Hound. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
