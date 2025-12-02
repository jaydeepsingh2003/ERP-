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
import { useFirebase, useQuery, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function StudentCoursesPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();

  // 1. Fetch student's profile to get their program
  const studentProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'students', user.uid);
  }, [firestore, user]);
  const { data: studentProfile, isLoading: isLoadingProfile } = useDoc(studentProfileRef);
  const studentProgram = studentProfile?.program;

  // 2. Fetch all courses that match the student's program
  const coursesQuery = useMemoFirebase(() => {
    if (!firestore || !studentProgram) return null;
    return query(collection(firestore, 'courses'), where('program', '==', studentProgram));
  }, [firestore, studentProgram]);
  const { data: enrolledCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

  const isLoading = isLoadingProfile || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Courses</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Enrolled Courses</CardTitle>
          <CardDescription>
            These are the courses you are enrolled in based on your program.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course Code</TableHead>
                <TableHead>Course Name</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Semester</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !enrolledCourses || enrolledCourses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No courses found for your program.
                  </TableCell>
                </TableRow>
              ) : (
                enrolledCourses.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-medium">{course.code}</TableCell>
                    <TableCell>{course.name}</TableCell>
                    <TableCell>{course.credits}</TableCell>
                    <TableCell>{course.semester}</TableCell>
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
