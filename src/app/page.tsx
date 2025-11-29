'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFirebase, errorEmitter, FirestorePermissionError, useQuery, useMemoFirebase } from '@/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader, ArrowRight, BookOpen, CheckSquare, LayoutGrid, Users, GraduationCap } from 'lucide-react';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Logo } from '@/components/logo';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const applicationSchema = z.object({
  program: z.string().min(1, 'Program is required'),
  statement: z.string().min(50, 'Personal statement must be at least 50 characters'),
  previousEducation: z.string().min(1, 'Previous education is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  tenthMarksCard: z.any().optional(),
  puMarksCard: z.any().optional(),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

function AdmissionForm() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const programsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'programs') : null, [firestore]);
  const { data: programs, isLoading: isLoadingPrograms } = useQuery(programsQuery);

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      program: '',
      statement: '',
      previousEducation: '',
      dateOfBirth: '',
    },
  });

  const onSubmit: SubmitHandler<ApplicationFormValues> = async (data) => {
    if (!firestore || !user) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You must be logged in to apply.",
      });
      return;
    }
    setIsSubmitting(true);
    
    const { tenthMarksCard, puMarksCard, ...formData } = data;
    
    const applicationData = {
      studentRef: user.uid,
      status: 'submitted',
      formData: formData,
      documents: {}, 
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
        const applicationsRef = collection(firestore, 'applications');
        addDoc(applicationsRef, applicationData).catch((error) => {
            const permissionError = new FirestorePermissionError({
                path: applicationsRef.path,
                operation: 'create',
                requestResourceData: applicationData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });

      toast({
        title: "Application Submitted!",
        description: "Your application has been received. We will review it shortly.",
      });
      form.reset();
    } catch (error) {
      console.error("Error submitting application:", error);
      toast({
        variant: "destructive",
        title: "Submission Failed",
        description: "There was an error submitting your application. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Admission Application Form</CardTitle>
        <CardDescription>Please fill out the form below to apply for a program.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="program"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Program of Interest</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingPrograms}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={isLoadingPrograms ? "Loading..." : "Select a program"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {programs?.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dateOfBirth"
              render={({ field }) => (
                  <FormItem>
                      <FormLabel>Date of Birth</FormLabel>
                      <FormControl>
                          <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                  </FormItem>
              )}
             />

            <FormField
              control={form.control}
              name="previousEducation"
              render={({ field }) => (
                  <FormItem>
                      <FormLabel>Previous Education</FormLabel>
                      <FormControl>
                          <Input placeholder="e.g., Anytown High School" {...field} />
                      </FormControl>
                      <FormMessage />
                  </FormItem>
              )}
             />
            
            <FormField
              control={form.control}
              name="statement"
              render={({ field }) => (
                  <FormItem>
                      <FormLabel>Personal Statement</FormLabel>
                      <FormControl>
                          <Textarea
                              placeholder="Tell us about yourself and why you want to join this program..."
                              className="min-h-32"
                              {...field}
                              />
                      </FormControl>
                       <FormDescription>
                          Minimum 50 characters.
                      </FormDescription>
                      <FormMessage />
                  </FormItem>
              )}
             />
            
              <FormField
                  control={form.control}
                  name="tenthMarksCard"
                  render={({ field }) => (
                      <FormItem>
                          <FormLabel>10th Marks Card</FormLabel>
                          <FormControl>
                              <Input type="file" {...form.register('tenthMarksCard')} />
                          </FormControl>
                           <FormDescription>
                              Please upload a PDF or image of your 10th grade marks card.
                          </FormDescription>
                          <FormMessage />
                      </FormItem>
                  )}
              />

              <FormField
                  control={form.control}
                  name="puMarksCard"
                  render={({ field }) => (
                      <FormItem>
                          <FormLabel>PU Marks Card</FormLabel>
                          <FormControl>
                              <Input type="file" {...form.register('puMarksCard')} />
                          </FormControl>
                           <FormDescription>
                              Please upload a PDF or image of your Pre-University marks card.
                          </FormDescription>
                          <FormMessage />
                      </FormItem>
                  )}
              />

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Submitting...</> : 'Submit Application'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}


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
            <Link href="#apply">Apply Now</Link>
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
                Start your journey with us. Fill out the application form below.
              </p>
            </div>
            <div className="max-w-2xl mx-auto">
              { user ? <AdmissionForm /> : (
                <Card className="text-center p-8">
                    <CardTitle>Please Login or Sign Up</CardTitle>
                    <CardDescription className="mt-2">You need to be logged in to apply for admission.</CardDescription>
                    <div className="mt-6 flex justify-center gap-4">
                        <Button asChild><Link href="/auth/login">Login</Link></Button>
                        <Button asChild variant="outline"><Link href="/auth/signup">Sign Up</Link></Button>
                    </div>
                </Card>
              )}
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
