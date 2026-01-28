'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

// API Base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003/api/v1';
const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || 'pk_test_51Sry2XCmYExWw99qx33tkR2t2IbvRI1TXlbrLypCV2yn5AaFBl7JhS9NNe3HIEDYFUtIIRNlymZCmyRNcveeJQYR00XEbRkdBi';

// Load Stripe
const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

// Plan type
interface Plan {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  currency: string;
  interval: 'month' | 'year';
  stripePriceId: string;
  description?: string;
}

// Stripe customer type
interface StripeCustomer {
  id: string;
  email: string;
  name?: string;
}

// Stripe subscription type
interface StripeSubscription {
  id: string;
  status: string;
  clientSecret?: string;
  currentPeriodEnd?: string;
  current_period_end?: number;
}

// Stripe Card Element Styles
const cardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      '::placeholder': {
        color: '#9ca3af',
      },
      iconColor: '#9ca3af',
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444',
    },
  },
  hidePostalCode: true,
};

// Main payment component
function PaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, token, isAuthenticated, isLoading } = useAuth();
  const stripe = useStripe();
  const elements = useElements();

  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [billingInterval, setBillingInterval] = useState<'month' | 'year'>('month');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingCustomer, setIsLoadingCustomer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'loading' | 'ready' | 'processing' | 'success' | 'error'>('loading');
  const [cardholderName, setCardholderName] = useState('');
  
  // Customer data from Stripe
  const [stripeCustomer, setStripeCustomer] = useState<StripeCustomer | null>(null);

  // Get or create customer in Stripe
  const getOrCreateCustomer = useCallback(async () => {
    if (!token || !user) return null;

    setIsLoadingCustomer(true);
    try {
      console.log('Getting or creating Stripe customer for:', user.email);
      
      const response = await fetch(`${API_BASE_URL}/customers/get-or-create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: user.email,
          name: user.display_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email,
          metadata: {
            user_id: user.id
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get/create customer');
      }

      const data = await response.json();
      console.log('Stripe customer:', data.data);
      
      setStripeCustomer(data.data);
      return data.data;
    } catch (err) {
      console.error('Error getting/creating customer:', err);
      setError(err instanceof Error ? err.message : 'Failed to setup payment account');
      return null;
    } finally {
      setIsLoadingCustomer(false);
    }
  }, [token, user]);

  // Check login and plan
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/payment');
      return;
    }

    // First: Check localStorage
    const savedPlan = localStorage.getItem('selectedPlan');
    if (savedPlan) {
      try {
        const plan = JSON.parse(savedPlan);
        setSelectedPlan(plan);
      } catch {
        // Ignore error
      }
    }

    // Second: Check URL params
    const planId = searchParams.get('plan');
    const priceId = searchParams.get('priceId');
    const interval = searchParams.get('interval') as 'month' | 'year' | null;

    if (priceId && !savedPlan) {
      setSelectedPlan({
        id: planId || 'dynamic',
        name: 'Selected Plan',
        nameAr: 'Selected Plan',
        price: 0,
        currency: 'USD',
        interval: interval || 'month',
        stripePriceId: priceId,
      });
    }

    if (!savedPlan && !priceId) {
      router.push('/plans');
      return;
    }

    if (interval) {
      setBillingInterval(interval);
    }
  }, [isLoading, isAuthenticated, searchParams, router]);

  // Get/create customer on page load
  useEffect(() => {
    if (isAuthenticated && user && token && selectedPlan) {
      getOrCreateCustomer().then((customer) => {
        if (customer) {
          setStep('ready');
        } else {
          setStep('error');
        }
      });
    }
  }, [isAuthenticated, user, token, selectedPlan, getOrCreateCustomer]);

  // Calculate price
  const getPrice = () => {
    if (!selectedPlan) return '0.00';
    if (billingInterval === 'year') {
      return (selectedPlan.price * 12 * 0.8).toFixed(2);
    }
    return selectedPlan.price.toFixed(2);
  };

  // Create subscription in Stripe (via Backend)
  const createSubscription = async (): Promise<StripeSubscription | null> => {
    if (!token || !stripeCustomer || !selectedPlan) {
      setError('Incomplete data');
      return null;
    }

    try {
      console.log('Creating subscription...', {
        customerId: stripeCustomer.id,
        priceId: selectedPlan.stripePriceId
      });

      const response = await fetch(`${API_BASE_URL}/plans/subscriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customerId: stripeCustomer.id,
          priceId: selectedPlan.stripePriceId,
          metadata: {
            user_id: user?.id,
            plan_name: selectedPlan.name
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create subscription');
      }

      const data = await response.json();
      console.log('Subscription created:', data.data);
      return data.data;
    } catch (err) {
      console.error('Error creating subscription:', err);
      throw err;
    }
  };

  // Save subscription to local database
  const saveSubscriptionToDatabase = async (stripeSubscription: StripeSubscription) => {
    if (!token || !user || !selectedPlan) return;

    try {
      // Calculate period end date
      let periodEnd: string;
      if (stripeSubscription.current_period_end) {
        periodEnd = new Date(stripeSubscription.current_period_end * 1000).toISOString();
      } else if (stripeSubscription.currentPeriodEnd) {
        periodEnd = stripeSubscription.currentPeriodEnd;
      } else {
        periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      }

      const response = await fetch(`${API_BASE_URL}/subscriptions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: user.id,
          stripe_subscription_id: stripeSubscription.id,
          stripe_customer_id: stripeCustomer?.id,
          stripe_price_id: selectedPlan.stripePriceId,
          plan_name: selectedPlan.name || selectedPlan.nameAr,
          status: stripeSubscription.status || 'active',
          billing_interval: billingInterval,
          billing_interval_count: 1,
          amount: Math.round(parseFloat(getPrice()) * 100),
          currency: selectedPlan.currency?.toLowerCase() || 'usd',
          current_period_end: periodEnd
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to save subscription to database:', errorData);
      } else {
        console.log('Subscription saved to database');
      }
    } catch (err) {
      console.error('Error saving subscription:', err);
    }
  };

  // Process payment
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsProcessing(true);
    setStep('processing');

    if (!stripe || !elements) {
      setError('Stripe has not loaded yet');
      setIsProcessing(false);
      setStep('error');
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      setError('Card element not found');
      setIsProcessing(false);
      setStep('error');
      return;
    }

    try {
      if (!cardholderName.trim()) {
        throw new Error('Please enter cardholder name');
      }

      if (!stripeCustomer) {
        throw new Error('Payment account not set up yet');
      }

      if (!selectedPlan?.stripePriceId) {
        throw new Error('No valid plan selected');
      }

      console.log('Processing payment for customer:', stripeCustomer.id);

      // 1. Create subscription in Backend (returns clientSecret)
      const subscription = await createSubscription();

      if (!subscription) {
        throw new Error('Failed to create subscription');
      }

      // 2. Confirm payment using clientSecret
      if (subscription.clientSecret) {
        console.log('Confirming payment with clientSecret...');
        
        const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(
          subscription.clientSecret,
          {
            payment_method: {
              card: cardElement,
              billing_details: {
                name: cardholderName,
                email: user?.email,
              },
            },
          }
        );

        if (confirmError) {
          console.error('Payment confirmation error:', confirmError);
          throw new Error(confirmError.message || 'Failed to confirm payment');
        }

        console.log('Payment confirmed:', paymentIntent?.status);

        if (paymentIntent?.status === 'succeeded') {
          console.log('✅ Payment succeeded!');
        } else if (paymentIntent?.status === 'requires_action') {
          console.log('Payment requires additional action (3D Secure)');
        }
      }

      // 3. Save subscription to local database
      await saveSubscriptionToDatabase(subscription);

      // Success!
      localStorage.removeItem('selectedPlan');
      setStep('success');
      router.push('/payment/success');

    } catch (err) {
      console.error('Payment error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while processing payment');
      setStep('error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Loading state
  if (isLoading || !selectedPlan || step === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">
            {isLoadingCustomer ? 'Setting up payment account...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-lg border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-bold text-white">
              Global Hound
            </Link>
            <Link
              href="/plans"
              className="text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Plans
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-24 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Order Summary */}
            <div className="order-2 lg:order-1">
              <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-6">Order Summary</h2>

                {/* Customer Info */}
                {stripeCustomer && (
                  <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                    <div className="flex items-center gap-2 text-green-400 text-sm">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>Payment account set up</span>
                    </div>
                    <p className="text-gray-400 text-xs mt-1" dir="ltr">
                      Customer ID: {stripeCustomer.id.substring(0, 20)}...
                    </p>
                  </div>
                )}

                {/* Plan Details */}
                <div className="flex items-center justify-between py-4 border-b border-gray-700">
                  <div>
                    <h3 className="text-white font-medium">{selectedPlan.nameAr || selectedPlan.name}</h3>
                    <p className="text-sm text-gray-400">
                      {billingInterval === 'month' ? 'Monthly' : 'Yearly'} subscription
                    </p>
                  </div>
                  <button
                    onClick={() => router.push('/plans')}
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    Change
                  </button>
                </div>

                {/* Billing Toggle */}
                <div className="py-4 border-b border-gray-700">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Subscription Type</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setBillingInterval('month')}
                        className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                          billingInterval === 'month'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:text-white'
                        }`}
                      >
                        Monthly
                      </button>
                      <button
                        onClick={() => setBillingInterval('year')}
                        className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                          billingInterval === 'year'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:text-white'
                        }`}
                      >
                        Yearly (-20%)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="py-4 space-y-2">
                  <div className="flex justify-between text-gray-400">
                    <span>Base Price</span>
                    <span>${selectedPlan.price.toFixed(2)}/month</span>
                  </div>
                  {billingInterval === 'year' && (
                    <div className="flex justify-between text-green-400">
                      <span>Yearly Discount (20%)</span>
                      <span>-${(selectedPlan.price * 12 * 0.2).toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* Total */}
                <div className="pt-4 border-t border-gray-700">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-white">Total</span>
                    <div className="text-left">
                      <span className="text-2xl font-bold text-white">${getPrice()}</span>
                      <span className="text-gray-400 text-sm mr-1">
                        /{billingInterval === 'month' ? 'month' : 'year'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Security Note */}
                <div className="mt-6 flex items-center gap-2 text-gray-400 text-sm">
                  <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <span>Payment is secure and encrypted by Stripe</span>
                </div>
              </div>
            </div>

            {/* Payment Form */}
            <div className="order-1 lg:order-2">
              <div className="bg-gray-800/50 backdrop-blur-lg rounded-2xl p-6 border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-6">Payment Information</h2>

                {/* Loading Customer State */}
                {isLoadingCustomer && (
                  <div className="mb-4 p-4 bg-blue-500/20 border border-blue-500/50 rounded-lg flex items-center gap-3">
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-500"></div>
                    <span className="text-blue-400">Setting up payment account...</span>
                  </div>
                )}

                {error && (
                  <div className="mb-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-400">
                    {error}
                    <button 
                      onClick={() => {
                        setError(null);
                        setStep('ready');
                      }}
                      className="block mt-2 text-sm underline hover:no-underline"
                    >
                      Try again
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Cardholder Name */}
                  <div>
                    <label className="block text-gray-400 text-sm mb-2">Cardholder Name</label>
                    <input
                      type="text"
                      value={cardholderName}
                      onChange={(e) => setCardholderName(e.target.value)}
                      placeholder="Name as it appears on card"
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                      required
                      disabled={isProcessing || isLoadingCustomer}
                    />
                  </div>

                  {/* Stripe Card Element */}
                  <div>
                    <label className="block text-gray-400 text-sm mb-2">Card Details</label>
                    <div className="px-4 py-4 bg-gray-700/50 border border-gray-600 rounded-xl focus-within:border-blue-500 transition-colors">
                      <CardElement options={cardElementOptions} />
                    </div>
                  </div>

                  {/* Email (readonly) */}
                  <div>
                    <label className="block text-gray-400 text-sm mb-2">Email</label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      readOnly
                      className="w-full px-4 py-3 bg-gray-700/30 border border-gray-700 rounded-xl text-gray-400 cursor-not-allowed"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isProcessing || isLoadingCustomer || !stripeCustomer || !stripe}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    {isProcessing ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                        <span>Processing payment...</span>
                      </>
                    ) : isLoadingCustomer ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                        <span>Setting up...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <span>Pay ${getPrice()}</span>
                      </>
                    )}
                  </button>

                  {/* Terms */}
                  <p className="text-center text-gray-400 text-sm">
                    By clicking Pay, you agree to our{' '}
                    <Link href="/terms" className="text-blue-400 hover:text-blue-300">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link href="/privacy" className="text-blue-400 hover:text-blue-300">
                      Privacy Policy
                    </Link>
                  </p>
                </form>
              </div>

              {/* Test Card Info */}
              <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                <h3 className="text-yellow-400 font-medium mb-2">🧪 Test Data</h3>
                <p className="text-gray-400 text-sm mb-2">For testing, use the following details:</p>
                <ul className="text-gray-400 text-sm space-y-1" dir="ltr">
                  <li>Card: 4242 4242 4242 4242</li>
                  <li>Expiry: 12/34</li>
                  <li>CVC: 123</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// Loading component for Suspense fallback
function PaymentLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
    </div>
  );
}

// Wrapper Component with Stripe Elements and Suspense
export default function PaymentPage() {
  return (
    <Suspense fallback={<PaymentLoading />}>
      <Elements stripe={stripePromise}>
        <PaymentForm />
      </Elements>
    </Suspense>
  );
}
