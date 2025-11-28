'use client';

import * as React from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader } from 'lucide-react';
import { useFirebase, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Image from 'next/image';

const profileSchema = z.object({
  displayName: z.string().min(1, 'Display name is required'),
  email: z.string().email('Invalid email address').min(1, 'Email is required'),
  phone: z.string().optional(),
  photo: z.any().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export default function StudentProfilePage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user]);

  const { data: userData, isLoading: isLoadingUser, error: userError } = useDoc(userDocRef);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: '',
      email: '',
      phone: '',
    },
  });

  const photoRef = form.register('photo');

  React.useEffect(() => {
    if (userData) {
      form.reset({
        displayName: userData.displayName || '',
        email: userData.email || '',
        phone: userData.phone || '',
      });
      setPhotoPreview(userData.photoURL);
    }
  }, [userData, form]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setPhotoPreview(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const onSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    if (!userDocRef) return;
    
    // In a real app, you would upload data.photo[0] to Firebase Storage
    // and get a download URL to save in Firestore.
    // For this example, we'll just update the other fields.
    
    const { photo, ...profileData } = data;

    const updateData: any = {
        ...profileData,
        updatedAt: serverTimestamp(),
        profileCompleted: true,
    };

    // If a new photo was selected, it would be uploaded here.
    // For now, we just show a toast message.
    if (photo && photo.length > 0) {
        toast({
            title: 'Photo Upload (Not Implemented)',
            description: 'In a real app, the new photo would be uploaded to storage now.',
        });
        // After upload, you would get the photoURL and add it to updateData
        // updateData.photoURL = newPhotoUrl;
    }

    await updateDoc(userDocRef, updateData).then(() => {
        toast({
            title: 'Profile Updated',
            description: 'Your profile has been successfully updated.',
        });
    }).catch(error => {
        console.error('Error updating profile:', error);
        // Only emit a permission error if it's a permission issue.
        if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'update',
                requestResourceData: updateData
            });
            errorEmitter.emit('permission-error', permissionError);
        } else {
             toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not update your profile.',
            });
        }
    });
  };
  
  if (isLoadingUser) {
    return <div className="flex justify-center items-center"><Loader className="animate-spin" /></div>;
  }

  if (userError) {
      return <div className="text-red-500">Error loading profile: {userError.message}</div>
  }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Profile</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>View and update your personal details here.</CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-20 w-20">
                            {photoPreview ? (
                                <Image src={photoPreview} alt="Profile Preview" width={80} height={80} className="object-cover rounded-full" />
                            ) : (
                                <>
                                    <AvatarImage src={userData?.photoURL} />
                                    <AvatarFallback>{userData?.displayName?.charAt(0) || 'U'}</AvatarFallback>
                                </>
                            )}
                        </Avatar>
                        <div className="grid gap-1">
                            <h2 className="text-xl font-bold">{userData?.displayName}</h2>
                            <p className="text-sm text-muted-foreground">{userData?.email}</p>
                        </div>
                    </div>
                     <FormField
                        control={form.control}
                        name="photo"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Profile Photo</FormLabel>
                                <FormControl>
                                    <Input 
                                        type="file" 
                                        accept="image/*" 
                                        {...photoRef} 
                                        onChange={handlePhotoChange}
                                    />
                                </FormControl>
                                <FormDescription>Upload a new profile picture.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="displayName"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Display Name</FormLabel>
                                <FormControl>
                                    <Input placeholder="Your full name" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Email Address</FormLabel>
                                <FormControl>
                                    <Input type="email" placeholder="your@email.com" {...field} disabled />
                                </FormControl>
                                <FormDescription>You cannot change your email address.</FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Phone Number</FormLabel>
                                <FormControl>
                                    <Input placeholder="Your phone number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : 'Save Changes'}
                    </Button>
                </form>
            </Form>
        </CardContent>
      </Card>
    </>
  );
}
