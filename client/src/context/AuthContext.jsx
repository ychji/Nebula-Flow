import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth as useClerkAuth, useUser } from '@clerk/clerk-react';

const CustomAuthContext = createContext();

export const useAuth = () => useContext(CustomAuthContext);

export const AuthProvider = ({ children }) => {
  const { getToken, isLoaded, isSignedIn } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 로컬 개발 환경에서는 Vite proxy 사용, 프로덕션에서는 환경변수(VITE_API_URL)로 백엔드 URL을 설정하세요.
  const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'https://여기에_배포된_백엔드_서버_URL을_입력하세요');

  useEffect(() => {
    let active = true;
    const fetchUser = async () => {
      if (isLoaded && isSignedIn && clerkUser) {
        try {
          const token = await getToken();
          const email = clerkUser.primaryEmailAddress?.emailAddress;
          
          if (!email) return;

          const res = await fetch(`${apiUrl}/api/user/sync`, {
            method: 'POST',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, clerkId: clerkUser.id, fullName: clerkUser.fullName || '' })
          });
          const data = await res.json();
          if (data.success && active) {
            setUser(data.user);
          }
        } catch (error) {
          console.error('Failed to sync user', error);
        } finally {
          if (active) setLoading(false);
        }
      } else if (isLoaded && !isSignedIn) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
      }
    };
    fetchUser();
    return () => { active = false; };
  }, [isLoaded, isSignedIn, clerkUser, apiUrl, getToken]);

  const updateDeposit = (newDeposit) => {
    if (user) {
      setUser({ ...user, deposit: newDeposit });
    }
  };

  return (
    <CustomAuthContext.Provider value={{ user, updateDeposit, loading, apiUrl, isSignedIn }}>
      {children}
    </CustomAuthContext.Provider>
  );
};
