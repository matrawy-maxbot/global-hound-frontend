'use client';

import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { useAuth } from '@/lib/auth-context';
import { useState } from 'react';

interface GoogleLoginButtonProps {
    onSuccess?: () => void;
    onError?: (error: string) => void;
}

export function GoogleLoginButton({ onSuccess, onError }: GoogleLoginButtonProps) {
    const { loginWithGoogle } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
        if (!credentialResponse.credential) {
            onError?.('لم يتم استلام بيانات من Google');
            return;
        }

        setIsLoading(true);
        
        try {
            const result = await loginWithGoogle(credentialResponse.credential);
            console.log('Login result:', result);
            
            if (result.success) {
                // انتظر قليلاً للتأكد من تحديث الـ state
                await new Promise(resolve => setTimeout(resolve, 100));
                onSuccess?.();
            } else {
                onError?.(result.error || 'فشل تسجيل الدخول عبر Google');
            }
        } catch (error) {
            console.error('Google login error:', error);
            onError?.('حدث خطأ أثناء تسجيل الدخول');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full flex justify-center">
            {isLoading ? (
                <button
                    type="button"
                    disabled
                    className="w-full py-3 px-4 bg-white text-gray-800 font-medium rounded-lg flex items-center justify-center gap-3 opacity-70 cursor-not-allowed"
                >
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-gray-800"></div>
                    جاري التحميل...
                </button>
            ) : (
                <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => onError?.('فشل تسجيل الدخول عبر Google')}
                    useOneTap={false}
                    theme="filled_blue"
                    shape="rectangular"
                    size="large"
                    width="350"
                    text="signin_with"
                />
            )}
        </div>
    );
}
