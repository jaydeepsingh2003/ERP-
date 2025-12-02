'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

export default function PostLoginPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: isUserDocLoading } = useDoc<{ role: string }>(userDocRef);

  useEffect(() => {
    const isLoading = isUserLoading || isUserDocLoading;
    if (isLoading) {
      return; // Wait until we have user and user data
    }

    if (!user) {
      router.push('/auth/login'); // Not logged in, send to login
      return;
    }

    if (userData?.role === 'student') {
       router.push('/student/dashboard');
    } else if (userData?.role === 'faculty') {
      router.push('/faculty/dashboard');
    } else if (userData?.role === 'super') {
       router.push('/dashboard');
    } else {
       // Default fallback for any other roles or if role is not set
       // This could also be a page to prompt profile completion
       router.push('/dashboard');
    }
    

  }, [user, userData, isUserLoading, isUserDocLoading, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Loading...</p>
    </div>
  );
}
