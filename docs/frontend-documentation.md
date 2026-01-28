# 📚 Global Hound Project Documentation - Frontend

## 📑 Table of Contents

1. [Overview](#-overview)
2. [Technologies Used](#️-technologies-used)
3. [Project Structure](#-project-structure)
4. [Authentication System](#-authentication-system)
   - [User Roles](#user-roles)
   - [User Interface](#user-interface)
   - [Auth Context](#auth-context)
   - [Token Management](#token-management)
5. [Pages and Components](#-pages-and-components)
   - [Home Page](#1-home-page-)
   - [Login Page](#2-login-page-login)
   - [Register Page](#3-register-page-register)
   - [Account Page](#4-account-page-account)
   - [Plans Page](#5-plans-page-plans)
   - [Payment Page](#6-payment-page-payment)
   - [Payment Success Page](#7-payment-success-page-paymentsuccess)
   - [User Management Page](#8-user-management-page-users)
   - [Admin Management Page](#9-admin-management-page-admins)
   - [Car Management Page](#10-car-management-page-cars)
6. [Components](#-components)
7. [Context Providers](#-context-providers)
8. [Configuration](#️-configuration)
9. [Design and Styles](#-design-and-styles)
10. [API Endpoints](#-api-endpoints)
11. [Scripts](#-scripts)
12. [Running the Project](#-running-the-project)
13. [Important Notes](#-important-notes)
14. [Security](#-security)
15. [Support and Contact](#-support-and-contact)

---

## 📋 Overview

**Global Hound** is a modern web application built with **Next.js 16**, **React 19**, and **TypeScript**. The application provides a comprehensive project management platform with multi-method authentication, paid subscription system via Stripe, and a control panel for users and admins.

---

## 🛠️ Technologies Used

### Frontend Stack
| Technology | Version | Description |
|------------|---------|-------------|
| Next.js | 16.1.4 | React framework for production |
| React | 19.2.3 | UI library |
| TypeScript | ^5 | Programming language |
| Tailwind CSS | ^4 | CSS framework for styling |
| @react-oauth/google | ^0.13.4 | Google OAuth authentication |
| @stripe/stripe-js | ^8.6.4 | Stripe for payments |
| @stripe/react-stripe-js | ^5.5.0 | React components for Stripe |

### Development Tools
- ESLint (^9) with eslint-config-next
- PostCSS with @tailwindcss/postcss
- TypeScript with @types/react and @types/node

---

## 📁 Project Structure

```
global-hound/
├── app/                          # Next.js App Router pages
│   ├── layout.tsx                # Main layout
│   ├── page.tsx                  # Home page
│   ├── globals.css               # Global styles
│   ├── account/
│   │   └── page.tsx              # Account page
│   ├── admins/
│   │   └── page.tsx              # Admin management page
│   ├── cars/
│   │   └── page.tsx              # Car management page
│   ├── login/
│   │   └── page.tsx              # Login page
│   ├── payment/
│   │   ├── page.tsx              # Payment page
│   │   └── success/
│   │       └── page.tsx          # Payment success page
│   ├── plans/
│   │   └── page.tsx              # Plans and pricing page
│   ├── register/
│   │   └── page.tsx              # Registration page
│   └── users/
│       └── page.tsx              # User management page
├── components/
│   └── google-login-button.tsx   # Google login button
├── lib/
│   ├── auth-context.tsx          # Authentication context
│   └── google-auth-provider.tsx  # Google OAuth provider
├── docs/
│   └── stripe-api-documentation.md
├── public/                       # Static files
├── .env.local                    # Environment variables
├── next.config.ts                # Next.js configuration
├── tsconfig.json                 # TypeScript configuration
├── package.json                  # Project dependencies
└── postcss.config.mjs            # PostCSS configuration
```

---

## 🔐 Authentication System

### Overview
The application supports two authentication methods:
1. **Local Authentication**: Login with email and password
2. **Google OAuth**: Login with Google account

### User Roles

```typescript
type UserRole = 'owner' | 'admin' | 'user' | 'guest';
```

| Role | Description | Permissions |
|------|-------------|-------------|
| `owner` | Owner | All permissions - Full management |
| `admin` | Admin | Customizable specific permissions |
| `user` | Regular user | Basic permissions |
| `guest` | Guest | No permissions |

### User Interface

```typescript
interface User {
    id: string;
    email: string;
    first_name?: string;
    last_name?: string;
    display_name?: string;
    avatar_url?: string;
    auth_provider: 'local' | 'google';
    created_at?: string;
    updated_at?: string;
}

interface AuthUser extends User {
    role: UserRole;
    permissions: string[];
    subscriptions: SubscriptionInfo[];
}
```

### Subscription Interface

```typescript
interface SubscriptionInfo {
    hasActiveSubscription: boolean;
    planName: string | null;
    status: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    billingInterval: string | null;
    amount: number | null;
    currency: string | null;
    stripeSubscriptionId: string | null;
}
```

### Auth Context

`AuthContext` provides the following functions and states:

```typescript
interface AuthContextType {
    // States
    user: AuthUser | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isOwner: boolean;
    isAdmin: boolean;
    hasActiveSubscription: boolean;
    subscriptions: SubscriptionInfo[];
    
    // Functions
    hasPermission: (permission: string) => boolean;
    hasSubscription: (planName: string) => boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
    loginWithGoogle: (credential: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}
```

### Token Management

1. **Token Storage**: `token` and `refreshToken` are stored in `localStorage`
2. **Token Refresh**: When token expires (401), automatic refresh is attempted
3. **Data Fetching**: User data, permissions, and subscriptions are fetched in parallel

### Authentication API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login/email` | Login with email and password |
| POST | `/auth/register` | Create new account |
| POST | `/auth/google` | Login via Google |
| POST | `/auth/refresh-token` | Refresh token |
| GET | `/auth/me` | Get current user data |
| GET | `/auth/validate` | Validate token and get permissions |

---

## 📄 Pages and Components

### 1. Home Page (`/`)

**File**: `app/page.tsx`

**Features**:
- Fixed navigation bar with links to plans and cars
- Display authentication status (login/logout)
- Hero section with welcome messages
- Display 3 main features:
  - 🔒 High Security - Advanced data protection
  - ⚡ Ultra Fast - Fast and reliable performance
  - ⚙️ Full Customization - Extensive customization options
- CTA for plan subscription
- Footer with copyright

**Dynamic Navigation**:
- For logged-in users: "Go to Dashboard" and "View Plans" buttons
- For visitors: "Get Started for Free" and "Login" buttons

---

### 2. Login Page (`/login`)

**File**: `app/login/page.tsx`

**Features**:
- Login form with email and password
- Google login button
- Dynamic error messages
- Redirect to account after success
- Protection from access for already logged-in users

**Validation**:
- Email field is required
- Password field is required

---

### 3. Register Page (`/register`)

**File**: `app/register/page.tsx`

**Features**:
- Comprehensive registration form with fields:
  - First name (optional)
  - Last name (optional)
  - Display name (optional)
  - Email (required)
  - Password (required - minimum 6 characters)
  - Confirm password (required)

**Validation**:
- Password match verification
- Password length (minimum 6 characters)

---

### 4. Account Page (`/account`)

**File**: `app/account/page.tsx`

**Features**:
- Display profile picture (Avatar)
- Display account information:
  - User ID
  - First and last name
  - Email
  - Display name
  - Creation and update dates
- Account type badge (Google/Local)
- Role badge (Owner/Admin/User)

**Control Panel** (for owner and admins):
- User Management - for owner or those with `view_users` permission
- Admin Management - for owner only
- Car Management - for owner or those with `view_cars` permission

**Subscriptions Section**:
- Display active subscriptions
- Plan and price information
- Renewal date
- Ability to cancel subscription

---

### 5. Plans Page (`/plans`)

**File**: `app/plans/page.tsx`

**Features**:
- Fetch plans from API dynamically
- Toggle between monthly and yearly billing (20% discount)
- Display default free plan
- Convert API data to display format

**Plan Interface**:

```typescript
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
```

**Plan Selection Logic**:
1. Free plan → Redirect to register or account
2. Paid plan + unregistered user → Save to localStorage → Register → Payment
3. Paid plan + registered user → Save to localStorage → Direct payment

---

### 6. Payment Page (`/payment`)

**File**: `app/payment/page.tsx`

**Features**:
- Full integration with Stripe Elements
- Automatic Stripe customer creation/fetching
- Card payment processing
- Save subscription to database

**Payment Steps**:
1. `loading` - Loading data
2. `ready` - Ready for payment
3. `processing` - Processing payment
4. `success` - Payment successful
5. `error` - Payment failed

**Stripe Interfaces**:

```typescript
interface StripeCustomer {
  id: string;
  email: string;
  name?: string;
}

interface StripeSubscription {
  id: string;
  status: string;
  clientSecret?: string;
  currentPeriodEnd?: string;
  current_period_end?: number;
}
```

**API Endpoints**:
- `POST /customers/get-or-create` - Create/fetch Stripe customer
- `POST /plans/subscriptions` - Create Stripe subscription
- `POST /subscriptions` - Save subscription to database

---

### 7. Payment Success Page (`/payment/success`)

**File**: `app/payment/success/page.tsx`

**Features**:
- Success message with icon
- Subscription details (invoice number, start date, status)
- Next steps
- Countdown timer for redirect (10 seconds)
- Buttons to navigate to account or home

---

### 8. User Management Page (`/users`)

**File**: `app/users/page.tsx`

**Access**: Owner or those with `view_users` permission

**Features**:
- User list with pagination
- Search users
- Filter by authentication type (Local/Google)
- Display subscription status for each user
- Load More system for progressive loading

**Subscription Interface**:

```typescript
interface Subscription {
    id: string;
    user_id: string;
    stripe_subscription_id?: string;
    stripe_customer_id?: string;
    plan_name: string;
    status: 'active' | 'canceled' | 'incomplete' | 'incomplete_expired' | 'past_due' | 'trialing' | 'unpaid' | 'paused';
    billing_interval: 'day' | 'week' | 'month' | 'year';
    amount: number;
    currency?: string;
    current_period_start?: string;
    current_period_end?: string;
    canceled_at?: string;
    created_at?: string;
}
```

---

### 9. Admin Management Page (`/admins`)

**File**: `app/admins/page.tsx`

**Access**: Owner only (`isOwner`)

**Features**:
- Current admins list
- Add new admin
- Edit admin permissions
- Delete admin
- Search and filter

**Available Permissions**:

```typescript
const AVAILABLE_PERMISSIONS = [
    { key: 'view_users', label: 'View Users', description: 'Allow viewing user list' },
    { key: 'view_cars', label: 'View Cars', description: 'Allow viewing car list' },
    { key: 'create_cars', label: 'Add Cars', description: 'Allow adding new cars' },
    { key: 'update_cars', label: 'Edit Cars', description: 'Allow editing car data' },
    { key: 'delete_cars', label: 'Delete Cars', description: 'Allow deleting cars' }
];
```

**Admin Interface**:

```typescript
interface ProjectAdmin {
    id: string;
    user_id: string;
    permissions: string[];
    created_at?: string;
    updated_at?: string;
    user?: User;
}
```

---

### 10. Car Management Page (`/cars`)

**File**: `app/cars/page.tsx`

**Access**: 
- View: Owner or those with `view_cars` permission
- Add: Owner or those with `create_cars` permission
- Edit: Owner or those with `update_cars` permission
- Delete: Owner or those with `delete_cars` permission

**Features**:
- Car list with pagination
- Search cars
- Filter by manufacturer and year
- Add new car
- Edit existing car
- Delete car

**Car Interface**:

```typescript
interface Car {
    id: string;
    car_make: string;
    car_model: string;
    car_model_year: number;
    car_vin: string;
    created_at?: string;
    updated_at?: string;
}
```

**Validation on Add**:
- All fields are required
- VIN must be 17 characters

---

## 🧩 Components

### GoogleLoginButton

**File**: `components/google-login-button.tsx`

**Function**: Google OAuth login button

**Properties**:
```typescript
interface GoogleLoginButtonProps {
    onSuccess?: () => void;
    onError?: (error: string) => void;
}
```

**Features**:
- Uses `@react-oauth/google`
- Loading state with Spinner
- Error handling
- Calls `loginWithGoogle` from AuthContext

---

## 🔧 Context Providers

### AuthProvider

**File**: `lib/auth-context.tsx`

Wraps the application and provides:
- Authentication state
- User information
- Login/logout functions
- Token management
- Permission verification

### GoogleAuthProvider

**File**: `lib/google-auth-provider.tsx`

Wraps the application with `GoogleOAuthProvider` from `@react-oauth/google`

```typescript
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
```

---

## ⚙️ Configuration

### Environment Variables (.env.local)

```env
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:3003/api/v1

# Google OAuth Client ID
NEXT_PUBLIC_GOOGLE_CLIENT_ID=501881985000-sdospc60po1uc4u99jticbeghbddvffg.apps.googleusercontent.com

# Stripe public key (in payment file)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Next.js Configuration (next.config.ts)

```typescript
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups', // Required for Google OAuth
          },
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'unsafe-none',
          },
        ],
      },
    ];
  },
};
```

### TypeScript Configuration (tsconfig.json)

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "strict": true,
    "jsx": "react-jsx",
    "moduleResolution": "bundler",
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

---

## 🎨 Design and Styles

### Color System

| Element | Color | Tailwind Class |
|---------|-------|----------------|
| Main background | Dark gray gradient | `from-gray-900 via-gray-800 to-gray-900` |
| Cards | Transparent gray | `bg-gray-800/50 backdrop-blur-lg` |
| Primary buttons | Blue | `bg-blue-600 hover:bg-blue-700` |
| Success buttons | Green | `bg-green-500` |
| Danger buttons | Red | `bg-red-500` |
| Primary text | White | `text-white` |
| Secondary text | Gray | `text-gray-400` |

### Shared Components

- **Navigation bar**: Fixed at top with blur effect
- **Cards**: Rounded corners with borders and shadows
- **Buttons**: Hover effects and disabled states
- **Input fields**: Dark background with focus ring effect
- **Error messages**: Transparent red background with borders
- **Loading Spinners**: Animated circles

---

## 🔗 API Endpoints

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login/email` | Login |
| POST | `/auth/register` | Register |
| POST | `/auth/google` | Google login |
| POST | `/auth/refresh-token` | Refresh token |
| GET | `/auth/me` | User data |
| GET | `/auth/validate` | Token validation |

### Users
| Method | Path | Description |
|--------|------|-------------|
| GET | `/users` | User list |
| GET | `/users/:id` | Specific user |

### Admins
| Method | Path | Description |
|--------|------|-------------|
| GET | `/project-admins` | Admins list |
| POST | `/project-admins` | Add admin |
| PUT | `/project-admins/:id` | Edit permissions |
| DELETE | `/project-admins/:id` | Delete admin |

### Cars
| Method | Path | Description |
|--------|------|-------------|
| GET | `/cars` | Cars list |
| POST | `/cars` | Add car |
| PUT | `/cars/:id` | Edit car |
| DELETE | `/cars/:id` | Delete car |

### Subscriptions and Payments
| Method | Path | Description |
|--------|------|-------------|
| GET | `/plans/subscription-prices` | Plans list |
| POST | `/plans/subscriptions` | Create Stripe subscription |
| POST | `/customers/get-or-create` | Create/fetch Stripe customer |
| POST | `/subscriptions` | Save subscription |
| POST | `/subscriptions/me/cancel` | Cancel subscription |
| GET | `/subscriptions/user/:id` | User subscriptions |

---

## 📦 Scripts

```json
{
  "scripts": {
    "dev": "next dev",        // Run development environment
    "build": "next build",    // Build for production
    "start": "next start",    // Run production
    "lint": "eslint"          // Code linting
  }
}
```

---

## 🚀 Running the Project

### Requirements
- Node.js 18+
- npm or yarn
- Backend API running on `http://localhost:3003`

### Setup Steps

```bash
# 1. Install dependencies
npm install

# 2. Create .env.local file
# Add required variables

# 3. Run development environment
npm run dev

# 4. Open browser at
http://localhost:3000
```

---

## 📝 Important Notes

1. **Permissions**: The permission system is flexible and extensible
2. **Google OAuth**: Requires setting up a project in Google Cloud Console

---

## 🔒 Security

### Configured Headers
- `Cross-Origin-Opener-Policy: same-origin-allow-popups` - To support Google OAuth popups
- `Cross-Origin-Embedder-Policy: unsafe-none` - For Stripe compatibility

### Permission Verification
- Token verification on every API request
- Role verification before displaying protected pages
- Permission verification before executing operations

---

## 📞 Support and Contact

- **Author:** El-khodary
- **Version:** 1.0.0
- **License:** ISC

---

*Last updated: January 2026*
