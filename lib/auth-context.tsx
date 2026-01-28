'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// ===================== Types =====================

export type UserRole = 'owner' | 'admin' | 'user' | 'guest';

export interface SubscriptionInfo {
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

export interface User {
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

export interface AuthUser extends User {
    role: UserRole;
    permissions: string[];
    subscriptions: SubscriptionInfo[];
}

interface AuthContextType {
    user: AuthUser | null;
    token: string | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isOwner: boolean;
    isAdmin: boolean;
    hasActiveSubscription: boolean;
    subscriptions: SubscriptionInfo[];
    hasPermission: (permission: string) => boolean;
    hasSubscription: (planName: string) => boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
    loginWithGoogle: (credential: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}

interface RegisterData {
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    display_name?: string;
}

interface TokenValidationResponse {
    message: string;
    userID: string;
    role?: UserRole;
    permissions?: string[];
    subscriptions?: SubscriptionInfo[];
}

// ===================== Context =====================

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ===================== API Base URL =====================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003/api/v1';

// ===================== Provider =====================

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // تحميل التوكن من localStorage عند بدء التطبيق
    useEffect(() => {
        const initAuth = async () => {
            const storedToken = localStorage.getItem('token');
            
            if (storedToken) {
                setToken(storedToken);
                await fetchUserData(storedToken);
            } else {
                setIsLoading(false);
            }
        };
        
        initAuth();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // جلب بيانات الدور والصلاحيات والاشتراكات
    const fetchRoleAndPermissions = async (authToken: string): Promise<{ role: UserRole; permissions: string[]; subscriptions: SubscriptionInfo[] }> => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/validate?token=${authToken}`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`
                }
            });

            if (response.ok) {
                const data: TokenValidationResponse = await response.json();
                return {
                    role: data.role || 'user',
                    permissions: data.permissions || [],
                    subscriptions: data.subscriptions || []
                };
            }
            return { role: 'user', permissions: [], subscriptions: [] };
        } catch {
            return { role: 'user', permissions: [], subscriptions: [] };
        }
    };

    // جلب بيانات المستخدم
    const fetchUserData = async (authToken: string): Promise<boolean> => {
        try {
            console.log('Fetching user with token:', authToken.substring(0, 20) + '...');
            const [userResponse, roleData] = await Promise.all([
                fetch(`${API_BASE_URL}/auth/me`, {
                    headers: {
                        'Authorization': `Bearer ${authToken}`
                    }
                }),
                fetchRoleAndPermissions(authToken)
            ]);

            console.log('Response status:', userResponse.status);

            if (userResponse.ok) {
                const data = await userResponse.json();
                console.log('User data received:', data);
                setUser({
                    ...data.user,
                    role: roleData.role,
                    permissions: roleData.permissions,
                    subscriptions: roleData.subscriptions
                });
                return true;
            } else if (userResponse.status === 401) {
                // التوكن غير صالح، حاول تحديثه
                const refreshToken = localStorage.getItem('refreshToken');
                if (refreshToken) {
                    const refreshed = await refreshAccessToken(refreshToken);
                    return refreshed;
                } else {
                    // فقط امسح التوكنات اذا لم يكن هناك refreshToken
                    logout();
                    return false;
                }
            } else if (userResponse.status === 404) {
                // المستخدم غير موجود في قاعدة البيانات - امسح التوكنات
                console.error('User not found in database, logging out');
                logout();
                return false;
            } else {
                // خطأ آخر - لا تمسح التوكنات
                console.error('Error fetching user, status:', userResponse.status);
                return false;
            }
        } catch (error) {
            console.error('Error fetching user:', error);
            // في حالة خطأ الشبكة، لا تمسح التوكنات
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    // تحديث التوكن
    const refreshAccessToken = async (refreshToken: string): Promise<boolean> => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ refreshToken })
            });

            if (response.ok) {
                const data = await response.json();
                setToken(data.token);
                localStorage.setItem('token', data.token);
                if (data.refreshToken) {
                    localStorage.setItem('refreshToken', data.refreshToken);
                }
                // جلب بيانات المستخدم والدور والصلاحيات
                const [userResponse, roleData] = await Promise.all([
                    fetch(`${API_BASE_URL}/auth/me`, {
                        headers: {
                            'Authorization': `Bearer ${data.token}`
                        }
                    }),
                    fetchRoleAndPermissions(data.token)
                ]);
                if (userResponse.ok) {
                    const userData = await userResponse.json();
                    setUser({
                        ...userData.user,
                        role: roleData.role,
                        permissions: roleData.permissions,
                        subscriptions: roleData.subscriptions
                    });
                    return true;
                }
                return false;
            } else {
                logout();
                return false;
            }
        } catch (error) {
            console.error('Error refreshing token:', error);
            logout();
            return false;
        }
    };

    // تسجيل الدخول بالإيميل وكلمة المرور
    const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login/email`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                // تخزين التوكنات أولاً
                localStorage.setItem('token', data.token);
                localStorage.setItem('refreshToken', data.refreshToken);
                
                // جلب الدور والصلاحيات
                const roleData = await fetchRoleAndPermissions(data.token);
                
                // تحديث الـ state
                setToken(data.token);
                setUser({
                    ...data.user,
                    role: roleData.role,
                    permissions: roleData.permissions,
                    subscriptions: roleData.subscriptions
                });
                
                return { success: true };
            } else {
                return { success: false, error: data.error || 'فشل تسجيل الدخول' };
            }
        } catch(error) {
            console.error('Login error:', error);
            return { success: false, error: 'حدث خطأ في الاتصال بالخادم' +  (error instanceof Error ? `: ${error.message}` : '') };
        }
    };

    // التسجيل
    const register = async (data: RegisterData): Promise<{ success: boolean; error?: string }> => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                setUser({
                    ...result.user,
                    role: 'user' as UserRole,
                    permissions: [],
                    subscriptions: []
                });
                setToken(result.token);
                localStorage.setItem('token', result.token);
                localStorage.setItem('refreshToken', result.refreshToken);
                return { success: true };
            } else {
                return { success: false, error: result.error || 'فشل التسجيل' };
            }
        } catch {
            return { success: false, error: 'حدث خطأ في الاتصال بالخادم' };
        }
    };

    // تسجيل الدخول عبر Google
    const loginWithGoogle = async (credential: string): Promise<{ success: boolean; error?: string; user?: User }> => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/google`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ credential })
            });

            const data = await response.json();
            console.log('Google login response:', data);

            if (response.ok) {
                // تخزين التوكنات أولاً
                localStorage.setItem('token', data.token);
                if (data.refreshToken) {
                    localStorage.setItem('refreshToken', data.refreshToken);
                }
                
                // جلب الدور والصلاحيات
                const roleData = await fetchRoleAndPermissions(data.token);
                
                // تحديث الـ state
                setToken(data.token);
                setUser({
                    ...data.user,
                    role: roleData.role,
                    permissions: roleData.permissions,
                    subscriptions: roleData.subscriptions
                });
                
                return { success: true, user: data.user };
            } else {
                return { success: false, error: data.error || 'فشل تسجيل الدخول عبر Google' };
            }
        } catch (error) {
            console.error('Google login error:', error);
            return { success: false, error: 'حدث خطأ في الاتصال بالخادم' };
        }
    };

    // تسجيل الخروج
    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
    };

    // تحديث بيانات المستخدم
    const refreshUser = async () => {
        if (token) {
            await fetchUserData(token);
        }
    };

    // التحقق من الصلاحيات
    const hasPermission = (permission: string): boolean => {
        if (!user) return false;
        if (user.role === 'owner') return true;
        return user.permissions.includes(permission);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isLoading,
                isAuthenticated: !!user,
                isOwner: user?.role === 'owner',
                isAdmin: user?.role === 'admin' || user?.role === 'owner',
                hasActiveSubscription: (user?.subscriptions?.length ?? 0) > 0 && user?.subscriptions?.some(sub => sub.hasActiveSubscription) || false,
                subscriptions: user?.subscriptions || [],
                hasSubscription: (planName: string) => user?.subscriptions?.some(sub => sub.hasActiveSubscription && sub.planName === planName) || false,
                hasPermission,
                login,
                register,
                loginWithGoogle,
                logout,
                refreshUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// ===================== Hook =====================

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
