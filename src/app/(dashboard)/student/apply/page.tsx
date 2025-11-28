'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader } from 'lucide-react';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";


const applicationSchema = z.object({
  program: z.string().min(1, 'Program is required'),
  statement: z.string().min(50, 'Personal statement must be at least 50 characters'),
  previousEducation: z.string().min(1, 'Previous education is required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  tenthMarksCard: z.any().optional(),
  puMarksCard: z.any().optional(),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

export default function ApplyForAdmissionPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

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
    
    // Note: File upload logic is not implemented here.
    // We are only handling the form data for now.
    const { tenthMarksCard, puMarksCard, ...formData } = data;
    
    const applicationData = {
      studentRef: user.uid,
      status: 'submitted',
      formData: formData, // Storing non-file data
      documents: {}, // Placeholder for document paths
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
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Apply for Admission</h1>
      </div>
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
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a program" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="bscs">B.Sc. Computer Science</SelectItem>
                        <SelectItem value="bba">B.B.A.</SelectItem>
                        <SelectItem value="arts">B.A. in Arts & Humanities</SelectItem>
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
    </>
  );
}
