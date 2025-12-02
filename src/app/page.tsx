'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFirebase } from '@/firebase';
import { Loader, ArrowRight, BookOpen, CheckSquare, LayoutGrid, Users, GraduationCap } from 'lucide-react';
import { Logo } from '@/components/logo';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const heroImage = PlaceHolderImages.find(img => img.id === 'landing-hero');

const featureCards = [
  {
    icon: BookOpen,
    title: 'Admissions Management',
    description: 'Streamline applications, reviews, and status tracking with AI-powered scoring.',
    link: '/admissions',
  },
  {
    icon: CheckSquare,
    title: 'Attendance Tracking',
    description: 'Efficiently manage and view attendance with predictive analysis.',
    link: '/attendance',
  },
  {
    icon: GraduationCap,
    title: 'Outcome-Based Education',
    description: 'Implement OBE, manage assessments, and get personalized learning paths.',
    link: '/obe',
  },
  {
    icon: LayoutGrid,
    title: 'Block Allocation',
    description: 'Automate class and exam schedules with AI-driven optimization.',
    link: '/block-allocation',
  },
];

const roleCards = [
    {
        role: 'SuperUser',
        description: 'Oversee and manage all aspects of the university ERP system.',
        buttons: [
            { label: 'Login', href: '/auth/login', variant: 'default' },
            { label: 'Login with Google', href: '#', variant: 'outline' },
        ],
        icon: Users,
    },
    {
        role: 'Faculty',
        description: 'Manage courses, track attendance, and monitor student progress.',
        buttons: [
            { label: 'Login', href: '/auth/login', variant: 'default' },
            { label: 'Login with Google', href: '#', variant: 'outline' },
        ],
        icon: Users,
    },
    {
        role: 'Student',
        description: 'Access your courses, view attendance, and track academic progress.',
        buttons: [
            { label: 'Login', href: '/auth/login', variant: 'default' },
            { label: 'Login with Google', href: '#', variant: 'outline' },
            { label: 'Sign up', href: '/auth/signup', variant: 'secondary' },
        ],
        icon: GraduationCap,
    }
]

export default function LandingPage() {
  const { user } = useFirebase();

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <Logo />
        <nav className="hidden md:flex items-center space-x-4">
          <Button variant="ghost" asChild>
            <Link href="#features">Features</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="#roles">Roles</Link>
          </Button>
           <Button variant="ghost" asChild>
            <Link href="/apply">Apply Now</Link>
          </Button>
          <Button asChild>
            <Link href="/auth/login">Login <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </nav>
        <div className="md:hidden">
             <Button asChild>
                <Link href="/auth/login">Login</Link>
            </Button>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative py-20 md:py-32 bg-card">
             {heroImage && (
                <Image
                    src={heroImage.imageUrl}
                    alt={heroImage.description}
                    fill
                    data-ai-hint={heroImage.imageHint}
                    className="object-cover opacity-10"
                />
            )}
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
                <h1 className="text-4xl md:text-6xl font-bold text-foreground tracking-tight">
                    The Future of Campus Management
                </h1>
                <p className="mt-4 max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground">
                    CampusConnect ERP is an all-in-one, AI-powered platform to streamline university operations and enhance the educational experience.
                </p>
                <div className="mt-8 flex justify-center gap-4">
                    <Button size="lg" asChild>
                        <Link href="/auth/signup">Get Started</Link>
                    </Button>
                    <Button size="lg" variant="outline" asChild>
                        <Link href="#features">Learn More</Link>
                    </Button>
                </div>
            </div>
        </section>

        {/* Apply Now Section */}
        <section id="apply" className="py-16 md:py-24 bg-background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold">Apply for Admission</h2>
              <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                Start your journey with us. Ready to apply?
              </p>
              <Button asChild size="lg" className="mt-6">
                <Link href="/apply">Proceed to Application</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Roles Section */}
        <section id="roles" className="py-16 md:py-24 bg-card">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                 <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold">One Platform, Multiple Roles</h2>
                    <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                        Tailored access and tools for every member of your institution.
                    </p>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                   {roleCards.map(({role, description, buttons, icon: Icon}) => (
                        <Card key={role} className="flex flex-col">
                            <CardHeader className="flex-row items-center gap-4">
                                <div className="bg-primary/10 p-3 rounded-full">
                                    <Icon className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                    <CardTitle>{role}</CardTitle>
                                    <CardDescription>{description}</CardDescription>
                                </div>
                            </CardHeader>
                            <CardContent className="flex-grow flex flex-col justify-end gap-2">
                                {buttons.map(button => (
                                    <Button key={button.label} asChild variant={button.variant as any} className="w-full">
                                        <Link href={button.href}>{button.label}</Link>
                                    </Button>
                                ))}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 md:py-24 bg-background">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold">AI-Powered Features</h2>
              <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                Intelligent tools designed for modern educational challenges.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {featureCards.map(({ icon: Icon, title, description, link }) => (
                <div key={title} className="text-center">
                  <div className="flex justify-center items-center mb-4">
                    <div className="bg-accent/10 p-4 rounded-full">
                      <Icon className="h-8 w-8 text-accent" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-muted-foreground">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row justify-between items-center">
          <Logo />
          <p className="text-sm text-muted-foreground mt-4 sm:mt-0">
            &copy; {new Date().getFullYear()} CampusConnect ERP. All rights reserved.
          </p>
          <div className="flex gap-4 mt-4 sm:mt-0">
             <Button variant="ghost" size="sm" asChild><Link href="#">Privacy Policy</Link></Button>
             <Button variant="ghost" size="sm" asChild><Link href="#">Terms of Service</Link></Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
