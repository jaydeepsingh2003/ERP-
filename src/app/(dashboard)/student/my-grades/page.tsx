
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
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

// Placeholder data - replace with actual data fetching
const placeholderGrades = [
    { id: '1', assessment: 'Quiz 1: Introduction', marks: 85, maxMarks: 100, status: 'Graded' },
    { id: '2', assessment: 'Mid-Term Exam', marks: 78, maxMarks: 100, status: 'Graded' },
    { id: '3', assessment: 'Assignment 1: Data Structures', marks: null, maxMarks: 50, status: 'Submitted' },
    { id: '4', assessment: 'Final Exam', marks: null, maxMarks: 100, status: 'Upcoming' },
];

const statusVariant: { [key: string]: 'default' | 'secondary' | 'outline' } = {
  Graded: 'default',
  Submitted: 'secondary',
  Upcoming: 'outline',
};

export default function StudentMyGradesPage() {
    const { firestore, user } = useFirebase();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);

    // 1. Fetch student's approved/enrolled applications to find their programs
    const applicationsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'applications'), 
            where('studentRef', '==', user.uid),
            where('status', 'in', ['admitted', 'enrolled'])
        );
    }, [firestore, user]);
    const { data: applications, isLoading: isLoadingApps } = useQuery(applicationsQuery);

    const approvedPrograms = React.useMemo(() => {
        if (!applications) return [];
        const programSet = new Set(applications.map(app => app.formData.program));
        return Array.from(programSet);
    }, [applications]);

    // 2. Fetch all courses that match the student's approved programs
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || approvedPrograms.length === 0) return null;
        return query(collection(firestore, 'courses'), where('program', 'in', approvedPrograms));
    }, [firestore, approvedPrograms]);
    const { data: enrolledCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const isLoading = isLoadingApps || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Grades</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>View Grades by Course</CardTitle>
            <CardDescription>Select one of your enrolled courses to see your marks and assessment statuses.</CardDescription>
            <div className="pt-4">
               <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoading}>
                    <SelectTrigger className="w-full md:w-[320px]">
                        <SelectValue placeholder={isLoading ? "Loading courses..." : "Select a Course"} />
                    </SelectTrigger>
                    <SelectContent>
                        {isLoading ? (
                            <div className="flex items-center justify-center p-2"><Loader className="animate-spin h-4 w-4" /></div>
                        ) : enrolledCourses?.length === 0 ? (
                            <SelectItem value="none" disabled>No enrolled courses found</SelectItem>
                        ) : (
                            enrolledCourses?.map(course => (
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
                  <TableHead>Assessment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Marks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           Please select a course to view your grades.
                        </TableCell>
                    </TableRow>
                ) : placeholderGrades.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           No grades have been posted for this course yet.
                        </TableCell>
                    </TableRow>
                ) : (
                    placeholderGrades.map((grade) => (
                        <TableRow key={grade.id}>
                            <TableCell className="font-medium">{grade.assessment}</TableCell>
                            <TableCell><Badge variant={statusVariant[grade.status]}>{grade.status}</Badge></TableCell>
                            <TableCell className="text-right">
                                {grade.marks !== null ? (
                                    <div className="flex items-center justify-end gap-2">
                                        <span>{grade.marks} / {grade.maxMarks}</span>
                                        <Progress value={(grade.marks / grade.maxMarks) * 100} className="w-24" />
                                    </div>
                                ) : (
                                    <span className="text-muted-foreground">-</span>
                                )}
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
