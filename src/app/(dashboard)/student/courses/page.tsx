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
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function StudentCoursesPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();

  const coursesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'courses');
  }, [firestore]);

  const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

  const handleEnroll = (courseName: string) => {
    // Placeholder for enrollment logic
    toast({
      title: 'Enrollment Request Sent',
      description: `Your request to enroll in ${courseName} has been submitted.`,
    });
  };

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Courses</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Available Courses</CardTitle>
          <CardDescription>
            Browse and enroll in the courses available for the upcoming semester.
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
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingCourses ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !courses || courses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    No courses are available at this time.
                  </TableCell>
                </TableRow>
              ) : (
                courses.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-medium">{course.code}</TableCell>
                    <TableCell>{course.name}</TableCell>
                    <TableCell>{course.credits}</TableCell>
                    <TableCell>{course.semester}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="default" size="sm" onClick={() => handleEnroll(course.name)}>
                        Enroll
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
