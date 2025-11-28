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
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where, getDocs, doc, collectionGroup } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function FacultyAttendancePage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [students, setStudents] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);
    const [attendance, setAttendance] = React.useState<{[key: string]: boolean}>({});

    const facultyCoursesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        // This assumes a 'courses' collection with a 'facultyId' field.
        return query(
            collection(firestore, 'courses'),
            where('facultyId', '==', user.uid)
        );
    }, [firestore, user]);

    const { data: myCourses, isLoading: isLoadingCourses } = useQuery(facultyCoursesQuery);

    React.useEffect(() => {
        const fetchStudents = async () => {
            if (!firestore || !selectedCourseId) {
                setStudents([]);
                return;
            };

            setIsLoadingStudents(true);
            setStudents([]);
            setAttendance({});
            
            try {
                // This is a placeholder query. A real app would have a proper student enrollment collection.
                // For now, we'll query all users with the role 'student' as a stand-in for enrolled students.
                const studentQuery = query(collection(firestore, 'users'), where('role', '==', 'student'));
                const querySnapshot = await getDocs(studentQuery);
                const studentList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                setStudents(studentList);
                // Default all students to present
                const initialAttendance = studentList.reduce((acc, student) => {
                    acc[student.id] = true;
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
    }, [selectedCourseId, firestore, toast]);

    const handleAttendanceChange = (studentId: string, isChecked: boolean) => {
        setAttendance(prev => ({ ...prev, [studentId]: isChecked }));
    };

    const handleSubmit = () => {
        // Here you would implement the logic to save the attendance data to Firestore.
        console.log("Submitting attendance:", { courseId: selectedCourseId, attendance });
        toast({
            title: "Attendance Submitted",
            description: "The attendance record has been saved.",
        });
    };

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
              <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''}>
                <SelectTrigger className="w-full md:w-[280px]">
                  <SelectValue placeholder="Select a Class" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingCourses ? (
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
                            No students enrolled in this course.
                        </TableCell>
                    </TableRow>
                 ) : (
                    students.map(student => (
                        <TableRow key={student.id}>
                            <TableCell>{student.id.substring(0, 8)}...</TableCell>
                            <TableCell className="font-medium">{student.displayName}</TableCell>
                            <TableCell className="text-center">
                                <Checkbox
                                    checked={attendance[student.id] || false}
                                    onCheckedChange={(checked) => handleAttendanceChange(student.id, !!checked)}
                                />
                            </TableCell>
                        </TableRow>
                    ))
                 )}
              </TableBody>
            </Table>
            <Button className="mt-4" disabled={!selectedCourseId || students.length === 0 || isLoadingStudents} onClick={handleSubmit}>
                Submit Attendance
            </Button>
          </CardContent>
        </Card>
    </>
  );
}
