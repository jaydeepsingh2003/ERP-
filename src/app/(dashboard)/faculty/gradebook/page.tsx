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
import { useFirebase, useQuery, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, getDocs, doc } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';

export default function FacultyGradebookPage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [students, setStudents] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);

    // 1. Fetch the faculty member's profile to get their assigned course IDs
    const facultyProfileRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'faculties', user.uid);
    }, [firestore, user]);
    const { data: facultyProfile, isLoading: isLoadingFacultyProfile } = useDoc(facultyProfileRef);

    // 2. Fetch the actual course documents based on the IDs from the profile
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || !facultyProfile?.courses || facultyProfile.courses.length === 0) return null;
        return query(collection(firestore, 'courses'), where('__name__', 'in', facultyProfile.courses));
    }, [firestore, facultyProfile]);
    const { data: myCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);


    React.useEffect(() => {
        const fetchStudents = async () => {
            if (!firestore || !selectedCourseId) {
                setStudents([]);
                return;
            };

            const selectedCourse = myCourses?.find(c => c.id === selectedCourseId);
            if (!selectedCourse) return;

            setIsLoadingStudents(true);
            setStudents([]);
            
            try {
                // Query students who are enrolled in the same program as the course
                const studentQuery = query(collection(firestore, 'students'), where('program', '==', selectedCourse.program));
                const querySnapshot = await getDocs(studentQuery);
                
                // Then, get the user details for each student
                const studentUserIds = querySnapshot.docs.map(d => d.data().userId);
                if (studentUserIds.length === 0) {
                     setStudents([]);
                     setIsLoadingStudents(false);
                     return;
                }

                const usersQuery = query(collection(firestore, 'users'), where('uid', 'in', studentUserIds));
                const usersSnapshot = await getDocs(usersQuery);

                const studentList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                setStudents(studentList);

            } catch (error) {
                console.error("Error fetching students:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load students for this course.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudents();
    }, [selectedCourseId, firestore, toast, myCourses]);

    const isLoading = isLoadingFacultyProfile || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Gradebook</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Manage Student Grades</CardTitle>
            <CardDescription>Select a course to view the gradebook and enter student marks.</CardDescription>
            <div className="flex flex-col md:flex-row gap-4 pt-4">
              <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoading}>
                <SelectTrigger className="w-full md:w-[320px]">
                  <SelectValue placeholder={isLoading ? "Loading courses..." : "Select a Course"} />
                </SelectTrigger>
                <SelectContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center p-2"><Loader className="animate-spin h-4 w-4" /></div>
                  ) : myCourses?.length === 0 ? (
                     <SelectItem value="none" disabled>No courses assigned</SelectItem>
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
                  <TableHead className="w-[40%]">Student Name</TableHead>
                  <TableHead className="w-[30%]">Student ID</TableHead>
                  <TableHead className="w-[30%] text-right">Overall Grade (%)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {isLoadingStudents ? (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center h-24">
                            <Loader className="mx-auto animate-spin" />
                        </TableCell>
                    </TableRow>
                 ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                            Select a course to see the gradebook.
                        </TableCell>
                    </TableRow>
                 ) : students.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                            No students enrolled in this course's program.
                        </TableCell>
                    </TableRow>
                 ) : (
                    students.map(student => (
                        <TableRow key={student.uid}>
                            <TableCell className="font-medium">{student.displayName}</TableCell>
                            <TableCell className="font-mono text-xs">{student.uid}</TableCell>
                            <TableCell className="text-right">
                               <Input type="number" className="w-24 ml-auto text-right" placeholder="N/A" />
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
