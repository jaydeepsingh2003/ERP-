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

    // For now, all roles go to the main dashboard.
    // This is where you would add role-based routing in the future.
    // Example:
    // if (userData?.role === 'admin') {
    //   router.push('/admin/dashboard');
    // } else {
    //   router.push('/dashboard');
    // }
    
    router.push('/dashboard');

  }, [user, userData, isUserLoading, isUserDocLoading, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Loading...</p>
    </div>
  );
}
