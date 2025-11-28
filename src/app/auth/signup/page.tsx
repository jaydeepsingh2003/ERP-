'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/logo';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useAuth, useFirestore, useUser, errorEmitter, FirestorePermissionError } from '@/firebase';
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

const loginHeroImage = PlaceHolderImages.find(img => img.id === 'login-hero');

export default function SignupPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/auth/post-login');
    }
  }, [user, isUserLoading, router]);

  const createUserDocument = async (user: any, displayName?: string, role: string = 'student') => {
    if (!user || !firestore) return;
    const userRef = doc(firestore, 'users', user.uid);
    const userData = {
      uid: user.uid,
      id: user.uid, // Add the 'id' field to match security rules
      role: role,
      email: user.email,
      displayName: displayName || user.displayName,
      phone: user.phoneNumber || '',
      photoURL: user.photoURL || '',
      profileCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    // Non-blocking write with detailed error handling
    setDoc(userRef, userData, { merge: true }).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'create',
            requestResourceData: userData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });
  };

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      // The user document creation is now non-blocking
      await createUserDocument(result.user, result.user.displayName, 'student');
      toast({ title: 'Success', description: 'Account created successfully.' });
      router.push('/auth/post-login');
    } catch (error: any)
      {
      console.error(error);
      let description = 'An error occurred during sign-up.';
      if (error.code === 'auth/email-already-in-use') {
        description = 'This email is already associated with an account. Please log in or use a different email.';
      } else if (error instanceof FirestorePermissionError) {
        description = "There was a problem setting up your account profile. Please contact support.";
      }
      toast({ variant: 'destructive', title: 'Error', description });
    }
  };
  
  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName) {
        toast({ variant: "destructive", title: "Full name is required."});
        return;
    }
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: fullName });
      // The user document creation is now non-blocking
      await createUserDocument(userCredential.user, fullName, 'student');

      toast({ title: 'Success', description: 'Account created successfully. Please check your email to verify your account.' });
      router.push('/auth/post-login');
    } catch (error: any) {
      console.error(error);
      let description = error.message;
      if (error.code === 'auth/email-already-in-use') {
        description = 'An account with this email address already exists. Please try logging in.';
      } else if (error instanceof FirestorePermissionError) {
        description = "There was a problem setting up your account profile. Please contact support.";
      }
      toast({ variant: 'destructive', title: 'Error', description });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading || user) {
    return <div className="flex items-center justify-center min-h-screen"><p>Loading...</p></div>;
  }

  return (
     <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2 xl:min-h-screen">
       <div className="flex items-center justify-center py-12">
        <div className="mx-auto grid w-[350px] gap-6">
          <div className="grid gap-2 text-center">
            <div className="flex justify-center mb-4">
              <Logo />
            </div>
            <h1 className="text-3xl font-bold">Sign Up</h1>
            <p className="text-balance text-muted-foreground">
              Enter your information to create an account
            </p>
          </div>
          <form onSubmit={handleEmailSignUp}>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="full-name">Full name</Label>
                <Input id="full-name" placeholder="John Doe" required value={fullName} onChange={e => setFullName(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
                 {isLoading ? 'Creating account...' : 'Create an account'}
              </Button>
            </div>
          </form>
          <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
            Sign up with Google
          </Button>
          <div className="mt-4 text-center text-sm">
            Already have an account?{' '}
            <Link href="/auth/login" className="underline">
              Login
            </Link>
          </div>
        </div>
      </div>
      <div className="hidden bg-muted lg:block">
        {loginHeroImage && (
            <Image
                src={loginHeroImage.imageUrl}
                alt={loginHeroImage.description}
                width="1200"
                height="1800"
                data-ai-hint={loginHeroImage.imageHint}
                className="h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
            />
        )}
      </div>
    </div>
  );
}
