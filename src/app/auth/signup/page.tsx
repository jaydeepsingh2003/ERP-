// This page is intentionally left blank.
// User signup is now handled by the admin through the application approval process.

'use client';

import Link from 'next/link';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Logo } from '@/components/logo';

export default function SignupPage() {

  return (
     <div className="w-full min-h-screen flex items-center justify-center p-4">
        <Card className="text-center p-8 max-w-lg mx-auto">
            <div className="flex justify-center mb-4">
                <Logo />
            </div>
            <CardTitle className="text-2xl">Account Creation</CardTitle>
            <CardDescription className="mt-2">
                Student accounts are created automatically by the administration after an admission application is approved.
                If your application has been approved, please check your email for login instructions.
            </CardDescription>
            <div className="mt-6 flex flex-col sm:flex-row justify-center gap-4">
                <Link href="/apply" className="underline text-sm text-primary">Submit an Application</Link>
                <Link href="/auth/login" className="underline text-sm text-primary">Login to your Account</Link>
            </div>
        </Card>
    </div>
  );
}
