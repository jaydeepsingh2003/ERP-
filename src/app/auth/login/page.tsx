
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/logo';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useAuth, useUser } from '@/firebase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  RecaptchaVerifier,
} from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

const loginHeroImage = PlaceHolderImages.find(img => img.id === 'login-hero');

export default function LoginPage() {
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mfaResolver, setMfaResolver] = useState<any>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push('/auth/post-login');
    }
  }, [user, isUserLoading, router]);

   useEffect(() => {
    // We need to check for auth.app to ensure auth is fully initialized.
    if (!recaptchaVerifierRef.current && auth?.app) {
      // Ensure the container is empty before creating a new verifier
      const container = document.getElementById('recaptcha-container');
      if (container) {
        container.innerHTML = '';
      }
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
  }, [auth]);


  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast({ title: 'Success', description: 'Logged in successfully.' });
      router.push('/auth/post-login');
    } catch (error: any) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast({ title: 'Success', description: 'Logged in successfully.' });
      router.push('/auth/post-login');
    } catch (error: any) {
      if (error.code === 'auth/multi-factor-required' && recaptchaVerifierRef.current) {
        const resolver = getMultiFactorResolver(auth, error);
        setMfaResolver(resolver);
        
        const phoneInfoOptions = {
          multiFactorHint: resolver.hints[0],
          session: resolver.session,
        };

        const phoneAuthProvider = new PhoneAuthProvider(auth);
        const verId = await phoneAuthProvider.verifyPhoneNumber(phoneInfoOptions, recaptchaVerifierRef.current);
        setVerificationId(verId);
        toast({ title: "Verification Code Sent", description: "A code has been sent to your registered phone number." });
      } else {
        console.error(error);
        toast({ variant: 'destructive', title: 'Error', description: error.message });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaSignIn = async () => {
    if (!mfaResolver || !verificationId || !verificationCode) return;
    setIsLoading(true);

    const cred = PhoneAuthProvider.credential(verificationId, verificationCode);
    const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(cred);

    try {
      await mfaResolver.resolveSignIn(multiFactorAssertion);
      toast({ title: 'Success', description: 'Logged in successfully.' });
      setMfaResolver(null); // Close dialog
      router.push('/auth/post-login');
    } catch (error: any) {
      console.error('MFA sign-in error', error);
      toast({ variant: 'destructive', title: 'MFA Error', description: 'Could not verify code. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isUserLoading || user) {
    return <div className="flex items-center justify-center min-h-screen"><p>Loading...</p></div>;
  }

  return (
    <>
      <div id="recaptcha-container"></div>
      <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2 xl:min-h-screen">
        <div className="flex items-center justify-center py-12 px-4">
          <div className="mx-auto grid w-[350px] gap-6">
            <div className="grid gap-2 text-center">
              <div className="flex justify-center mb-4">
                <Logo />
              </div>
              <h1 className="text-3xl font-bold">Login</h1>
              <p className="text-balance text-muted-foreground">
                Enter your email below to login to your account
              </p>
            </div>
            <form onSubmit={handleEmailSignIn}>
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="m@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="password">Password</Label>
                    <Link href="/auth/forgot-password" className="ml-auto inline-block text-sm underline">
                      Forgot your password?
                    </Link>
                  </div>
                  <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? 'Logging in...' : 'Login'}
                </Button>
              </div>
            </form>
            <div className="mt-4 text-center text-sm">
              Received an admission confirmation? Check your SMS for login details.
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
      
      <Dialog open={!!mfaResolver} onOpenChange={(open) => !open && setMfaResolver(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              A verification code has been sent to your phone. Please enter it below.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="mfa-code">Verification Code</Label>
              <Input
                id="mfa-code"
                placeholder="Enter 6-digit code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMfaResolver(null)}>Cancel</Button>
            <Button onClick={handleMfaSignIn} disabled={isLoading}>
              {isLoading ? 'Verifying...' : 'Verify & Sign In'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
