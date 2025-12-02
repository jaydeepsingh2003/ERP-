'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader, User, Mail, Phone, GraduationCap, Calendar, Info, FileText, BookOpen } from 'lucide-react';
import { useFirebase, useDoc, useQuery, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where } from 'firebase/firestore';
import { format } from 'date-fns';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  applied: 'secondary',
  in_review: 'outline',
  admitted: 'default',
  rejected: 'destructive',
  enrolled: 'default',
};

export default function StudentProfilePage({ params }: { params: { studentId: string } }) {
  const { firestore } = useFirebase();
  const { studentId } = params;

  // Fetch user data from 'users' collection
  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !studentId) return null;
    return doc(firestore, 'users', studentId);
  }, [firestore, studentId]);
  const { data: userData, isLoading: isLoadingUser } = useDoc(userDocRef);

  // Fetch student profile data from 'students' collection
  const studentProfileRef = useMemoFirebase(() => {
    if (!firestore || !studentId) return null;
    return doc(firestore, 'students', studentId);
  }, [firestore, studentId]);
  const { data: studentProfileData, isLoading: isLoadingProfile } = useDoc(studentProfileRef);
  
  // Fetch courses that match the student's program
  const coursesQuery = useMemoFirebase(() => {
    if (!firestore || !studentProfileData?.program) return null;
    return query(collection(firestore, 'courses'), where('program', '==', studentProfileData.program));
  }, [firestore, studentProfileData]);
  const { data: enrolledCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);


  const isLoading = isLoadingUser || isLoadingProfile || isLoadingCourses;
  
  if (isLoading) {
    return <div className="flex h-full items-center justify-center"><Loader className="animate-spin" /></div>;
  }

  if (!userData && !studentProfileData) {
    return <div className="text-center text-muted-foreground">No profile data found for this student.</div>;
  }

  return (
    <>
      <div className="flex items-center mb-6">
        <h1 className="text-lg font-semibold md:text-2xl">Student Profile</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
            <Card>
                <CardContent className="pt-6 flex flex-col items-center gap-4">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={userData?.photoURL} alt={userData?.displayName} />
                        <AvatarFallback className="text-3xl">{userData?.displayName?.charAt(0) || 'S'}</AvatarFallback>
                    </Avatar>
                    <div className="text-center">
                        <h2 className="text-2xl font-bold">{userData?.displayName}</h2>
                        <p className="text-muted-foreground">{userData?.email}</p>
                    </div>
                     <Badge variant={statusVariant[studentProfileData?.admissionStatus as keyof typeof statusVariant] || 'secondary'} className="capitalize text-sm">
                        {studentProfileData?.admissionStatus?.replace('_', ' ') || 'Status Unknown'}
                     </Badge>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="flex items-center gap-3 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span>{userData?.email || 'N/A'}</span>
                    </div>
                     <div className="flex items-center gap-3 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{userData?.phone || 'N/A'}</span>
                    </div>
                </CardContent>
            </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Academic Information</CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                        <GraduationCap className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Program</p>
                            <p className="font-semibold">{studentProfileData?.program || 'N/A'}</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3">
                        <Calendar className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Batch</p>
                            <p className="font-semibold">{studentProfileData?.batch || 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <Info className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Admission Status</p>
                            <p className="font-semibold capitalize">{studentProfileData?.admissionStatus?.replace('_', ' ') || 'N/A'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
            
            <Card>
                 <CardHeader>
                    <CardTitle>Enrolled Courses</CardTitle>
                    <CardDescription>Courses the student is enrolled in based on their program.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoadingCourses ? <Loader className="animate-spin" /> :
                     !enrolledCourses || enrolledCourses.length === 0 ? <p className="text-sm text-muted-foreground">No courses found for this student's program.</p> :
                     <div className="flex flex-wrap gap-2">
                        {enrolledCourses.map(course => (
                            <Badge key={course.id} variant="secondary">{course.code} - {course.name}</Badge>
                        ))}
                     </div>
                    }
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                        <Calendar className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Date of Birth</p>
                            <p className="font-semibold">{studentProfileData?.personalInfo?.dateOfBirth ? format(new Date(studentProfileData.personalInfo.dateOfBirth), 'PPP') : 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <User className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Gender</p>
                            <p className="font-semibold capitalize">{studentProfileData?.personalInfo?.gender || 'N/A'}</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 sm:col-span-2">
                        <User className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Guardian's Name</p>
                            <p className="font-semibold">{studentProfileData?.personalInfo?.guardianName || 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3 sm:col-span-2">
                        <FileText className="h-5 w-5 text-primary mt-1" />
                        <div>
                            <p className="text-sm text-muted-foreground">Address</p>
                            <p className="font-semibold">{studentProfileData?.personalInfo?.address || 'N/A'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </>
  );
}
