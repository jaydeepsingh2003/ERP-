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
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase, useQuery, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, query, where, getDocs, doc, collectionGroup, addDoc, serverTimestamp } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function FacultyAttendancePage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [students, setStudents] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);
    const [attendance, setAttendance] = React.useState<{[key: string]: boolean}>({});
    const [isSubmitting, setIsSubmitting] = React.useState(false);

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
            setAttendance({});
            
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
                // Default all students to present
                const initialAttendance = studentList.reduce((acc, student) => {
                    acc[student.uid] = true;
                    return acc;
                }, {} as {[key: string]: boolean});
                setAttendance(initialAttendance);

            } catch (error) {
                console.error("Error fetching students:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load students for this course.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudents();
    }, [selectedCourseId, firestore, toast, myCourses]);

    const handleAttendanceChange = (studentId: string, isChecked: boolean) => {
        setAttendance(prev => ({ ...prev, [studentId]: isChecked }));
    };

    const handleSubmit = async () => {
        if (!firestore || !user || !selectedCourseId) return;

        setIsSubmitting(true);
        const attendanceData = {
            courseRef: selectedCourseId,
            facultyRef: user.uid,
            date: serverTimestamp(),
            slot: '09:00-10:00', // Placeholder slot
            present: attendance,
            sessionId: `${selectedCourseId}_${format(new Date(), 'yyyy-MM-dd')}` // Example unique ID
        };
        
        const attendanceRef = collection(firestore, 'attendance');
        try {
            await addDoc(attendanceRef, attendanceData);
            toast({
                title: "Attendance Submitted",
                description: "The attendance record has been saved.",
            });
            // Reset state after successful submission
            setSelectedCourseId(null);
        } catch (error) {
             const permissionError = new FirestorePermissionError({
                path: attendanceRef.path,
                operation: 'create',
                requestResourceData: attendanceData,
            });
            errorEmitter.emit('permission-error', permissionError);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isLoading = isLoadingFacultyProfile || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Manage Attendance</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Mark Attendance</CardTitle>
            <CardDescription>Select a class you are teaching to mark attendance for today.</CardDescription>
            <div className="flex flex-col md:flex-row gap-4 pt-4">
              <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoading}>
                <SelectTrigger className="w-full md:w-[280px]">
                  <SelectValue placeholder={isLoading ? "Loading courses..." : "Select a Class"} />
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
                  <TableHead>Student ID</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead className="text-center">Present</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {isLoadingStudents ? (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center">
                            <Loader className="mx-auto animate-spin" />
                        </TableCell>
                    </TableRow>
                 ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                            Select a class to see the student list.
                        </TableCell>
                    </TableRow>
                 ) : students.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground">
                            No students enrolled in this course's program.
                        </TableCell>
                    </TableRow>
                 ) : (
                    students.map(student => (
                        <TableRow key={student.uid}>
                            <TableCell>{student.uid.substring(0, 8)}...</TableCell>
                            <TableCell className="font-medium">{student.displayName}</TableCell>
                            <TableCell className="text-center">
                                <Checkbox
                                    checked={attendance[student.uid] ?? true}
                                    onCheckedChange={(checked) => handleAttendanceChange(student.uid, !!checked)}
                                />
                            </TableCell>
                        </TableRow>
                    ))
                 )}
              </TableBody>
            </Table>
            <Button className="mt-4" disabled={!selectedCourseId || students.length === 0 || isLoadingStudents || isSubmitting} onClick={handleSubmit}>
                {isSubmitting ? <><Loader className="mr-2 h-4 w-4 animate-spin"/>Submitting...</> : "Submit Attendance"}
            </Button>
          </CardContent>
        </Card>
    </>
  );
}
