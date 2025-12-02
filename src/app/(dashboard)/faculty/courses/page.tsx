'use client';

import * as React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useFirebase, useQuery, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, where, getDocs, doc } from 'firebase/firestore';
import { Loader, Users, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function MyCoursesPage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [studentsInSelectedCourse, setStudentsInSelectedCourse] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);
    
    // 1. Fetch faculty's profile to get assigned courses
    const facultyProfileRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'faculties', user.uid);
    }, [firestore, user]);
    const { data: facultyProfile, isLoading: isLoadingFacultyProfile } = useDoc(facultyProfileRef);

    // 2. Fetch the course documents based on the IDs from the profile
    const facultyCoursesQuery = useMemoFirebase(() => {
        if (!firestore || !facultyProfile?.courses || facultyProfile.courses.length === 0) return null;
        return query(collection(firestore, 'courses'), where('__name__', 'in', facultyProfile.courses));
    }, [firestore, facultyProfile]);
    const { data: myCourses, isLoading: isLoadingCourses } = useQuery(facultyCoursesQuery);

    // 3. Fetch all student profiles to calculate enrollment counts
    const allStudentsQuery = useMemoFirebase(() => {
        if(!firestore) return null;
        return collection(firestore, 'students');
    }, [firestore]);
    const { data: allStudents, isLoading: isLoadingAllStudents } = useQuery(allStudentsQuery);
    
    const courseEnrollmentCounts = React.useMemo(() => {
        const counts = new Map<string, number>();
        if (!myCourses || !allStudents) return counts;

        myCourses.forEach(course => {
            const enrolledCount = allStudents.filter(student => student.program === course.program).length;
            counts.set(course.id, enrolledCount);
        });
        return counts;
    }, [myCourses, allStudents]);

    React.useEffect(() => {
        const fetchStudentsForCourse = async () => {
            if (!firestore || !selectedCourseId) {
                setStudentsInSelectedCourse([]);
                return;
            };

            const selectedCourse = myCourses?.find(c => c.id === selectedCourseId);
            if (!selectedCourse || !selectedCourse.program) {
                toast({ variant: 'destructive', title: 'Error', description: 'Selected course does not have a program assigned.' });
                setStudentsInSelectedCourse([]);
                return;
            }

            setIsLoadingStudents(true);
            setStudentsInSelectedCourse([]);
            
            try {
                // Query student profiles who are enrolled in the same program as the course
                const studentProfilesQuery = query(collection(firestore, 'students'), where('program', '==', selectedCourse.program));
                const profileSnapshot = await getDocs(studentProfilesQuery);
                
                const studentUserIds = profileSnapshot.docs.map(d => d.data().userId);
                
                if (studentUserIds.length === 0) {
                     setStudentsInSelectedCourse([]);
                     setIsLoadingStudents(false);
                     return;
                }

                // Query the users collection to get details like name and email
                const usersQuery = query(collection(firestore, 'users'), where('uid', 'in', studentUserIds));
                const usersSnapshot = await getDocs(usersQuery);

                const studentList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setStudentsInSelectedCourse(studentList);

            } catch (error) {
                console.error("Error fetching students for course:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load student roster for this course.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudentsForCourse();
    }, [selectedCourseId, firestore, toast, myCourses]);

    const isLoadingData = isLoadingFacultyProfile || isLoadingCourses || isLoadingAllStudents;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Courses</h1>
      </div>

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {isLoadingData ? (
             Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}><CardHeader><Loader className="animate-spin"/></CardHeader></Card>
             ))
          ) : myCourses && myCourses.length > 0 ? (
            myCourses.map(course => (
                 <Card 
                    key={course.id} 
                    className={cn("cursor-pointer hover:bg-muted/50 transition-colors", selectedCourseId === course.id && "ring-2 ring-primary")}
                    onClick={() => setSelectedCourseId(course.id)}
                 >
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <BookOpen className="h-5 w-5 text-primary"/>
                            {course.code}: {course.name}
                        </CardTitle>
                        <CardDescription>{course.program}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Users className="h-4 w-4"/>
                            <span>{courseEnrollmentCounts.get(course.id) || 0} students enrolled</span>
                        </div>
                    </CardContent>
                </Card>
            ))
          ) : (
            <div className="md:col-span-3 text-center text-muted-foreground py-8">No courses assigned to you.</div>
          )}
       </div>

      <Card>
          <CardHeader>
            <CardTitle>Student Roster</CardTitle>
            <CardDescription>
                {selectedCourseId 
                    ? `Students enrolled in the program for ${myCourses?.find(c => c.id === selectedCourseId)?.code}.`
                    : "Select a course above to view the list of enrolled students."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {isLoadingStudents ? (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            <Loader className="mx-auto animate-spin" />
                        </TableCell>
                    </TableRow>
                 ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                            Please select a course to view the roster.
                        </TableCell>
                    </TableRow>
                 ) : studentsInSelectedCourse.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                            No students are enrolled in this course's program.
                        </TableCell>
                    </TableRow>
                 ) : (
                    studentsInSelectedCourse.map(student => (
                        <TableRow key={student.uid}>
                            <TableCell className="font-mono text-xs">{student.uid}</TableCell>
                            <TableCell className="font-medium">{student.displayName}</TableCell>
                            <TableCell className="hidden sm:table-cell">{student.email}</TableCell>
                            <TableCell className="text-right">
                                <Button variant="outline" size="sm" asChild>
                                  <Link href={`/faculty/student/${student.uid}`}>View Profile</Link>
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))
                 )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
    </>
  );
}
