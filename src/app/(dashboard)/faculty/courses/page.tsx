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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase, useQuery, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, where, getDocs, doc } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function StudentEnrollmentsPage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [students, setStudents] = React.useState<any[]>([]);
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


    React.useEffect(() => {
        const fetchStudents = async () => {
            if (!firestore || !selectedCourseId) {
                setStudents([]);
                return;
            };

            const selectedCourse = myCourses?.find(c => c.id === selectedCourseId);
            if (!selectedCourse || !selectedCourse.program) {
                toast({ variant: 'destructive', title: 'Error', description: 'Selected course does not have a program assigned.' });
                setStudents([]);
                return;
            }

            setIsLoadingStudents(true);
            setStudents([]);
            
            try {
                // Query student profiles who are enrolled in the same program as the course
                const studentProfilesQuery = query(collection(firestore, 'students'), where('program', '==', selectedCourse.program));
                const profileSnapshot = await getDocs(studentProfilesQuery);
                
                const studentUserIds = profileSnapshot.docs.map(d => d.data().userId);
                
                if (studentUserIds.length === 0) {
                     setStudents([]);
                     setIsLoadingStudents(false);
                     return;
                }

                // Query the users collection to get details like name and email
                const usersQuery = query(collection(firestore, 'users'), where('uid', 'in', studentUserIds));
                const usersSnapshot = await getDocs(usersQuery);

                const studentList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                setStudents(studentList);
            } catch (error) {
                console.error("Error fetching students for course:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load student roster for this course.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudents();
    }, [selectedCourseId, firestore, toast, myCourses]);

    const isLoadingData = isLoadingFacultyProfile || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Student Enrollments</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Course Roster</CardTitle>
            <CardDescription>Select one of your courses to view the list of enrolled students based on their program.</CardDescription>
            <div className="pt-4">
                <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoadingData}>
                    <SelectTrigger className="w-full md:w-[320px]">
                        <SelectValue placeholder={isLoadingData ? "Loading your courses..." : "Select a Course"} />
                    </SelectTrigger>
                    <SelectContent>
                        {isLoadingData ? (
                            <div className="flex items-center justify-center p-2"><Loader className="animate-spin h-4 w-4" /></div>
                        ) : myCourses?.length === 0 ? (
                            <SelectItem value="none" disabled>No courses assigned to you</SelectItem>
                        ) : (
                            myCourses?.map(course => (
                                <SelectItem key={course.id} value={course.id}>{course.code} - {course.name}</SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Email</TableHead>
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
                 ) : students.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                            No students are enrolled in this course's program.
                        </TableCell>
                    </TableRow>
                 ) : (
                    students.map(student => (
                        <TableRow key={student.uid}>
                            <TableCell className="font-mono text-xs">{student.uid}</TableCell>
                            <TableCell className="font-medium">{student.displayName}</TableCell>
                            <TableCell>{student.email}</TableCell>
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
