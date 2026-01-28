# 📚 توثيق مشروع Global Hound - Frontend

## � فهرس المحتويات

1. [نظرة عامة](#-نظرة-عامة)
2. [التقنيات المستخدمة](#️-التقنيات-المستخدمة)
3. [هيكل المشروع](#-هيكل-المشروع)
4. [نظام المصادقة](#-نظام-المصادقة-authentication-system)
   - [أنواع المستخدمين](#أنواع-المستخدمين-user-roles)
   - [واجهة المستخدم](#واجهة-المستخدم-user-interface)
   - [سياق المصادقة](#سياق-المصادقة-auth-context)
   - [آلية إدارة التوكن](#آلية-إدارة-التوكن)
5. [الصفحات والمكونات](#-الصفحات-والمكونات)
   - [الصفحة الرئيسية](#1-الصفحة-الرئيسية-)
   - [صفحة تسجيل الدخول](#2-صفحة-تسجيل-الدخول-login)
   - [صفحة التسجيل](#3-صفحة-التسجيل-register)
   - [صفحة الحساب](#4-صفحة-الحساب-account)
   - [صفحة الخطط](#5-صفحة-الخطط-plans)
   - [صفحة الدفع](#6-صفحة-الدفع-payment)
   - [صفحة نجاح الدفع](#7-صفحة-نجاح-الدفع-paymentsuccess)
   - [صفحة إدارة المستخدمين](#8-صفحة-إدارة-المستخدمين-users)
   - [صفحة إدارة المشرفين](#9-صفحة-إدارة-المشرفين-admins)
   - [صفحة إدارة السيارات](#10-صفحة-إدارة-السيارات-cars)
6. [المكونات](#-المكونات)
7. [مزودات السياق](#-مزودات-السياق-context-providers)
8. [الإعدادات](#️-الإعدادات)
9. [التصميم والأنماط](#-التصميم-والأنماط)
10. [نقاط نهاية API](#-نقاط-نهاية-api-api-endpoints)
11. [سكربتات التشغيل](#-سكربتات-التشغيل)
12. [تشغيل المشروع](#-تشغيل-المشروع)
13. [ملاحظات مهمة](#-ملاحظات-مهمة)
14. [الأمان والحماية](#-الأمان-والحماية)
15. [الدعم والتواصل](#-الدعم-والتواصل)

---

## �📋 نظرة عامة

**Global Hound** هو تطبيق ويب حديث مبني باستخدام **Next.js 16** مع **React 19** و **TypeScript**. يوفر التطبيق منصة شاملة لإدارة المشاريع مع نظام مصادقة متعدد الطرق، نظام اشتراكات مدفوعة عبر Stripe، ولوحة تحكم للمستخدمين والمشرفين.

---

## 🛠️ التقنيات المستخدمة

### Frontend Stack
| التقنية | الإصدار | الوصف |
|---------|---------|-------|
| Next.js | 16.1.4 | إطار عمل React للإنتاج |
| React | 19.2.3 | مكتبة واجهة المستخدم |
| TypeScript | ^5 | لغة البرمجة |
| Tailwind CSS | ^4 | إطار CSS للتنسيق |
| @react-oauth/google | ^0.13.4 | مصادقة Google OAuth |
| @stripe/stripe-js | ^8.6.4 | Stripe للمدفوعات |
| @stripe/react-stripe-js | ^5.5.0 | مكونات React لـ Stripe |

### أدوات التطوير
- ESLint (^9) مع eslint-config-next
- PostCSS مع @tailwindcss/postcss
- TypeScript مع @types/react و @types/node

---

## 📁 هيكل المشروع

```
global-hound/
├── app/                          # صفحات Next.js App Router
│   ├── layout.tsx                # التخطيط الرئيسي
│   ├── page.tsx                  # الصفحة الرئيسية
│   ├── globals.css               # الأنماط العامة
│   ├── account/
│   │   └── page.tsx              # صفحة الحساب الشخصي
│   ├── admins/
│   │   └── page.tsx              # صفحة إدارة المشرفين
│   ├── cars/
│   │   └── page.tsx              # صفحة إدارة السيارات
│   ├── login/
│   │   └── page.tsx              # صفحة تسجيل الدخول
│   ├── payment/
│   │   ├── page.tsx              # صفحة الدفع
│   │   └── success/
│   │       └── page.tsx          # صفحة نجاح الدفع
│   ├── plans/
│   │   └── page.tsx              # صفحة الخطط والأسعار
│   ├── register/
│   │   └── page.tsx              # صفحة التسجيل
│   └── users/
│       └── page.tsx              # صفحة إدارة المستخدمين
├── components/
│   └── google-login-button.tsx   # زر تسجيل الدخول بـ Google
├── lib/
│   ├── auth-context.tsx          # سياق المصادقة
│   └── google-auth-provider.tsx  # مزود Google OAuth
├── docs/
│   └── stripe-api-documentation.md
├── public/                       # الملفات الثابتة
├── .env.local                    # متغيرات البيئة
├── next.config.ts                # إعدادات Next.js
├── tsconfig.json                 # إعدادات TypeScript
├── package.json                  # تبعيات المشروع
└── postcss.config.mjs            # إعدادات PostCSS
```

---

## 🔐 نظام المصادقة (Authentication System)

### نظرة عامة
يدعم التطبيق طريقتين للمصادقة:
1. **Local Authentication**: تسجيل الدخول بالبريد الإلكتروني وكلمة المرور
2. **Google OAuth**: تسجيل الدخول عبر حساب Google

### أنواع المستخدمين (User Roles)

```typescript
type UserRole = 'owner' | 'admin' | 'user' | 'guest';
```

| الدور | الوصف | الصلاحيات |
|-------|-------|-----------|
| `owner` | المالك | جميع الصلاحيات - إدارة كاملة |
| `admin` | مشرف | صلاحيات محددة قابلة للتخصيص |
| `user` | مستخدم عادي | صلاحيات أساسية |
| `guest` | زائر | بدون صلاحيات |

### واجهة المستخدم (User Interface)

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

### واجهة الاشتراك (Subscription Interface)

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

### سياق المصادقة (Auth Context)

يوفر `AuthContext` الوظائف والحالات التالية:

```typescript
interface AuthContextType {
    // الحالات
    user: AuthUser | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isOwner: boolean;
    isAdmin: boolean;
    hasActiveSubscription: boolean;
    subscriptions: SubscriptionInfo[];
    
    // الوظائف
    hasPermission: (permission: string) => boolean;
    hasSubscription: (planName: string) => boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
    loginWithGoogle: (credential: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}
```

### آلية إدارة التوكن

1. **تخزين التوكن**: يتم تخزين `token` و `refreshToken` في `localStorage`
2. **تحديث التوكن**: عند انتهاء صلاحية التوكن (401)، يتم محاولة تحديثه تلقائياً
3. **جلب البيانات**: يتم جلب بيانات المستخدم والصلاحيات والاشتراكات بالتوازي

### نقاط نهاية API للمصادقة

| الطريقة | المسار | الوصف |
|---------|--------|-------|
| POST | `/auth/login/email` | تسجيل الدخول بالبريد وكلمة المرور |
| POST | `/auth/register` | إنشاء حساب جديد |
| POST | `/auth/google` | تسجيل الدخول عبر Google |
| POST | `/auth/refresh-token` | تحديث التوكن |
| GET | `/auth/me` | جلب بيانات المستخدم الحالي |
| GET | `/auth/validate` | التحقق من التوكن وجلب الصلاحيات |

---

## 📄 الصفحات والمكونات

### 1. الصفحة الرئيسية (`/`)

**الملف**: `app/page.tsx`

**الميزات**:
- شريط تنقل ثابت مع روابط للخطط والسيارات
- عرض حالة المصادقة (تسجيل الدخول/الخروج)
- قسم Hero مع رسائل ترحيبية
- عرض 3 ميزات رئيسية:
  - 🔒 High Security - حماية متقدمة للبيانات
  - ⚡ Ultra Fast - أداء سريع وموثوق
  - ⚙️ Full Customization - خيارات تخصيص واسعة
- CTA للاشتراك في الخطط
- Footer مع حقوق النشر

**التنقل الديناميكي**:
- للمستخدمين المسجلين: زر "Go to Dashboard" و "View Plans"
- للزوار: زر "Get Started for Free" و "Login"

---

### 2. صفحة تسجيل الدخول (`/login`)

**الملف**: `app/login/page.tsx`

**الميزات**:
- نموذج تسجيل الدخول بالبريد وكلمة المرور
- زر تسجيل الدخول عبر Google
- رسائل خطأ ديناميكية
- إعادة التوجيه للحساب بعد النجاح
- حماية من الوصول للمستخدمين المسجلين مسبقاً

**التحقق**:
- حقل البريد الإلكتروني مطلوب
- حقل كلمة المرور مطلوب

---

### 3. صفحة التسجيل (`/register`)

**الملف**: `app/register/page.tsx`

**الميزات**:
- نموذج تسجيل شامل مع الحقول:
  - الاسم الأول (اختياري)
  - الاسم الأخير (اختياري)
  - اسم العرض (اختياري)
  - البريد الإلكتروني (مطلوب)
  - كلمة المرور (مطلوب - 6 أحرف على الأقل)
  - تأكيد كلمة المرور (مطلوب)

**التحقق**:
- تطابق كلمتي المرور
- طول كلمة المرور (6 أحرف على الأقل)

---

### 4. صفحة الحساب (`/account`)

**الملف**: `app/account/page.tsx`

**الميزات**:
- عرض صورة الملف الشخصي (Avatar)
- عرض معلومات الحساب:
  - معرف المستخدم
  - الاسم الأول والأخير
  - البريد الإلكتروني
  - اسم العرض
  - تاريخ الإنشاء والتحديث
- شارة نوع الحساب (Google/Local)
- شارة الدور (Owner/Admin/User)

**لوحة التحكم** (للمالك والمشرفين):
- إدارة المستخدمين - للمالك أو من لديه صلاحية `view_users`
- إدارة المشرفين - للمالك فقط
- إدارة السيارات - للمالك أو من لديه صلاحية `view_cars`

**قسم الاشتراكات**:
- عرض الاشتراكات النشطة
- معلومات الخطة والسعر
- تاريخ التجديد
- إمكانية إلغاء الاشتراك

---

### 5. صفحة الخطط (`/plans`)

**الملف**: `app/plans/page.tsx`

**الميزات**:
- جلب الخطط من API ديناميكياً
- التبديل بين الفواتير الشهرية والسنوية (خصم 20%)
- عرض خطة مجانية افتراضية
- تحويل بيانات API لتنسيق العرض

**واجهة الخطة**:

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

**منطق اختيار الخطة**:
1. الخطة المجانية → إعادة توجيه للتسجيل أو الحساب
2. الخطة المدفوعة + مستخدم غير مسجل → حفظ في localStorage → التسجيل → الدفع
3. الخطة المدفوعة + مستخدم مسجل → حفظ في localStorage → الدفع مباشرة

---

### 6. صفحة الدفع (`/payment`)

**الملف**: `app/payment/page.tsx`

**الميزات**:
- تكامل كامل مع Stripe Elements
- إنشاء/جلب عميل Stripe تلقائياً
- معالجة الدفع بالبطاقة
- حفظ الاشتراك في قاعدة البيانات

**خطوات الدفع**:
1. `loading` - تحميل البيانات
2. `ready` - جاهز للدفع
3. `processing` - معالجة الدفع
4. `success` - نجاح الدفع
5. `error` - فشل الدفع

**واجهات Stripe**:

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

**نقاط نهاية API**:
- `POST /customers/get-or-create` - إنشاء/جلب عميل Stripe
- `POST /plans/subscriptions` - إنشاء اشتراك Stripe
- `POST /subscriptions` - حفظ الاشتراك في قاعدة البيانات

---

### 7. صفحة نجاح الدفع (`/payment/success`)

**الملف**: `app/payment/success/page.tsx`

**الميزات**:
- رسالة نجاح مع أيقونة
- تفاصيل الاشتراك (رقم الفاتورة، تاريخ البدء، الحالة)
- الخطوات التالية
- عداد تنازلي للإعادة التوجيه (10 ثوانٍ)
- أزرار للانتقال للحساب أو الرئيسية

---

### 8. صفحة إدارة المستخدمين (`/users`)

**الملف**: `app/users/page.tsx`

**الوصول**: المالك أو من لديه صلاحية `view_users`

**الميزات**:
- قائمة المستخدمين مع الترقيم
- البحث في المستخدمين
- فلترة حسب نوع المصادقة (Local/Google)
- عرض حالة الاشتراك لكل مستخدم
- نظام Load More للتحميل التدريجي

**واجهة الاشتراك**:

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

### 9. صفحة إدارة المشرفين (`/admins`)

**الملف**: `app/admins/page.tsx`

**الوصول**: المالك فقط (`isOwner`)

**الميزات**:
- قائمة المشرفين الحاليين
- إضافة مشرف جديد
- تعديل صلاحيات المشرف
- حذف مشرف
- البحث والفلترة

**الصلاحيات المتاحة**:

```typescript
const AVAILABLE_PERMISSIONS = [
    { key: 'view_users', label: 'View Users', description: 'Allow viewing user list' },
    { key: 'view_cars', label: 'View Cars', description: 'Allow viewing car list' },
    { key: 'create_cars', label: 'Add Cars', description: 'Allow adding new cars' },
    { key: 'update_cars', label: 'Edit Cars', description: 'Allow editing car data' },
    { key: 'delete_cars', label: 'Delete Cars', description: 'Allow deleting cars' }
];
```

**واجهة المشرف**:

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

### 10. صفحة إدارة السيارات (`/cars`)

**الملف**: `app/cars/page.tsx`

**الوصول**: 
- العرض: المالك أو من لديه صلاحية `view_cars`
- الإضافة: المالك أو من لديه صلاحية `create_cars`
- التعديل: المالك أو من لديه صلاحية `update_cars`
- الحذف: المالك أو من لديه صلاحية `delete_cars`

**الميزات**:
- قائمة السيارات مع الترقيم
- البحث في السيارات
- فلترة حسب الشركة المصنعة والسنة
- إضافة سيارة جديدة
- تعديل سيارة موجودة
- حذف سيارة

**واجهة السيارة**:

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

**التحقق عند الإضافة**:
- جميع الحقول مطلوبة
- رقم VIN يجب أن يكون 17 حرفاً

---

## 🧩 المكونات

### GoogleLoginButton

**الملف**: `components/google-login-button.tsx`

**الوظيفة**: زر تسجيل الدخول عبر Google OAuth

**الخصائص**:
```typescript
interface GoogleLoginButtonProps {
    onSuccess?: () => void;
    onError?: (error: string) => void;
}
```

**الميزات**:
- يستخدم `@react-oauth/google`
- حالة تحميل مع Spinner
- معالجة الأخطاء
- استدعاء `loginWithGoogle` من AuthContext

---

## 🔧 مزودات السياق (Context Providers)

### AuthProvider

**الملف**: `lib/auth-context.tsx`

يلف التطبيق ويوفر:
- حالة المصادقة
- معلومات المستخدم
- وظائف تسجيل الدخول/الخروج
- إدارة التوكنات
- التحقق من الصلاحيات

### GoogleAuthProvider

**الملف**: `lib/google-auth-provider.tsx`

يلف التطبيق بـ `GoogleOAuthProvider` من `@react-oauth/google`

```typescript
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
```

---

## ⚙️ الإعدادات

### متغيرات البيئة (.env.local)

```env
# رابط API الخلفية
NEXT_PUBLIC_API_URL=http://localhost:3003/api/v1

# معرف Google OAuth Client
NEXT_PUBLIC_GOOGLE_CLIENT_ID=501881985000-sdospc60po1uc4u99jticbeghbddvffg.apps.googleusercontent.com

# مفتاح Stripe العام (في ملف الدفع)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### إعدادات Next.js (next.config.ts)

```typescript
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups', // مطلوب لـ Google OAuth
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

### إعدادات TypeScript (tsconfig.json)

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

## 🎨 التصميم والأنماط

### نظام الألوان

| العنصر | اللون | Tailwind Class |
|--------|-------|----------------|
| الخلفية الرئيسية | تدرج رمادي داكن | `from-gray-900 via-gray-800 to-gray-900` |
| البطاقات | رمادي شفاف | `bg-gray-800/50 backdrop-blur-lg` |
| الأزرار الرئيسية | أزرق | `bg-blue-600 hover:bg-blue-700` |
| أزرار النجاح | أخضر | `bg-green-500` |
| أزرار الخطر | أحمر | `bg-red-500` |
| النص الرئيسي | أبيض | `text-white` |
| النص الثانوي | رمادي | `text-gray-400` |

### المكونات المشتركة

- **شريط التنقل**: ثابت أعلى الصفحة مع blur effect
- **البطاقات**: حواف مستديرة مع حدود وظل
- **الأزرار**: تأثيرات hover وحالات disabled
- **الحقول**: خلفية داكنة مع تأثير focus ring
- **رسائل الخطأ**: خلفية حمراء شفافة مع حدود
- **Loading Spinners**: دوائر متحركة

---

## 🔗 نقاط نهاية API (API Endpoints)

### المصادقة
| الطريقة | المسار | الوصف |
|---------|--------|-------|
| POST | `/auth/login/email` | تسجيل الدخول |
| POST | `/auth/register` | التسجيل |
| POST | `/auth/google` | تسجيل الدخول بـ Google |
| POST | `/auth/refresh-token` | تحديث التوكن |
| GET | `/auth/me` | بيانات المستخدم |
| GET | `/auth/validate` | التحقق من التوكن |

### المستخدمين
| الطريقة | المسار | الوصف |
|---------|--------|-------|
| GET | `/users` | قائمة المستخدمين |
| GET | `/users/:id` | مستخدم محدد |

### المشرفين
| الطريقة | المسار | الوصف |
|---------|--------|-------|
| GET | `/project-admins` | قائمة المشرفين |
| POST | `/project-admins` | إضافة مشرف |
| PUT | `/project-admins/:id` | تعديل صلاحيات |
| DELETE | `/project-admins/:id` | حذف مشرف |

### السيارات
| الطريقة | المسار | الوصف |
|---------|--------|-------|
| GET | `/cars` | قائمة السيارات |
| POST | `/cars` | إضافة سيارة |
| PUT | `/cars/:id` | تعديل سيارة |
| DELETE | `/cars/:id` | حذف سيارة |

### الاشتراكات والدفع
| الطريقة | المسار | الوصف |
|---------|--------|-------|
| GET | `/plans/subscription-prices` | قائمة الخطط |
| POST | `/plans/subscriptions` | إنشاء اشتراك Stripe |
| POST | `/customers/get-or-create` | إنشاء/جلب عميل Stripe |
| POST | `/subscriptions` | حفظ الاشتراك |
| POST | `/subscriptions/me/cancel` | إلغاء الاشتراك |
| GET | `/subscriptions/user/:id` | اشتراكات مستخدم |

---

## 📦 سكربتات التشغيل

```json
{
  "scripts": {
    "dev": "next dev",        // تشغيل بيئة التطوير
    "build": "next build",    // بناء الإنتاج
    "start": "next start",    // تشغيل الإنتاج
    "lint": "eslint"          // فحص الكود
  }
}
```

---

## 🚀 تشغيل المشروع

### متطلبات التشغيل
- Node.js 18+
- npm أو yarn
- Backend API يعمل على `http://localhost:3003`

### خطوات التشغيل

```bash
# 1. تثبيت التبعيات
npm install

# 2. إنشاء ملف .env.local
# أضف المتغيرات المطلوبة

# 3. تشغيل بيئة التطوير
npm run dev

# 4. فتح المتصفح على
http://localhost:3000
```

---

## 📝 ملاحظات مهمة

1. **الصلاحيات**: نظام الصلاحيات مرن وقابل للتوسع
2. **Google OAuth**: يتطلب إعداد مشروع في Google Cloud Console

---

## 🔒 الأمان والحماية

### Headers المُعدّة
- `Cross-Origin-Opener-Policy: same-origin-allow-popups` - لدعم Google OAuth popups
- `Cross-Origin-Embedder-Policy: unsafe-none` - للتوافق مع Stripe

### التحقق من الصلاحيات
- التحقق من التوكن في كل طلب API
- التحقق من الدور قبل عرض الصفحات المحمية
- التحقق من الصلاحيات قبل تنفيذ العمليات

---

## 📞 الدعم والتواصل

- **المؤلف:** El-khodary
- **الإصدار:** 1.0.0
- **الترخيص:** ISC

---

*آخر تحديث: يناير 2026*
