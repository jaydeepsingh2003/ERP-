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
            where('status', 'in', ['approved', 'admitted', 'enrolled'])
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
    
    // 3. Fetch assessments for the selected course
    const assessmentsQuery = useMemoFirebase(() => {
        if (!firestore || !selectedCourseId) return null;
        return query(collection(firestore, 'assessments'), where('courseId', '==', selectedCourseId));
    }, [firestore, selectedCourseId]);
    const { data: assessments, isLoading: isLoadingAssessments } = useQuery(assessmentsQuery);

    const isLoading = isLoadingApps || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Grades</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Gradebook Details</CardTitle>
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
                {isLoadingAssessments ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           <Loader className="mx-auto animate-spin"/>
                        </TableCell>
                    </TableRow>
                ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           Please select a course to view your grades.
                        </TableCell>
                    </TableRow>
                ) : assessments && assessments.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           No assessments have been posted for this course yet.
                        </TableCell>
                    </TableRow>
                ) : (
                    assessments?.map((assessment) => (
                        <TableRow key={assessment.id}>
                            <TableCell className="font-medium">{assessment.title}</TableCell>
                            <TableCell><Badge variant="outline">Upcoming</Badge></TableCell>
                            <TableCell className="text-right">
                                <span className="text-muted-foreground">-- / {assessment.totalMarks}</span>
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
