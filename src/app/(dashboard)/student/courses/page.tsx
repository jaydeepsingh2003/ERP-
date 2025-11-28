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
import { collection, query, where } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function StudentCoursesPage() {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();

  // 1. Fetch all courses
  const coursesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'courses');
  }, [firestore]);
  const { data: allCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

  // 2. Fetch attendance records for the current student to determine enrollment
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'attendance');
  }, [firestore, user]);
  const { data: allAttendance, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);

  // 3. Process data to separate enrolled and available courses
  const { enrolledCourses, availableCourses } = React.useMemo(() => {
    if (!allCourses || !user) {
      return { enrolledCourses: [], availableCourses: [] };
    }

    if (!allAttendance) {
        // If attendance hasn't loaded, assume all are available
        return { enrolledCourses: [], availableCourses: allCourses };
    }

    const enrolledCourseIds = new Set<string>();
    allAttendance.forEach(session => {
        if (session.present && user.uid in session.present) {
            enrolledCourseIds.add(session.courseRef);
        }
    });

    const enrolled: any[] = [];
    const available: any[] = [];

    allCourses.forEach(course => {
      if (enrolledCourseIds.has(course.id)) {
        enrolled.push(course);
      } else {
        available.push(course);
      }
    });

    return { enrolledCourses: enrolled, availableCourses: available };
  }, [allCourses, allAttendance, user]);


  const handleEnroll = (courseName: string) => {
    // Placeholder for enrollment logic
    toast({
      title: 'Enrollment Request Sent',
      description: `Your request to enroll in ${courseName} has been submitted.`,
    });
  };

  const isLoading = isLoadingCourses || isLoadingAttendance;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Courses</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Enrolled Courses</CardTitle>
          <CardDescription>
            These are the courses you are currently enrolled in for this semester.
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
              ) : enrolledCourses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    You are not enrolled in any courses.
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
      
      <Card>
        <CardHeader>
          <CardTitle>Available Courses for Enrollment</CardTitle>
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
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : availableCourses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No new courses are available for enrollment at this time.
                  </TableCell>
                </TableRow>
              ) : (
                availableCourses.map((course) => (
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
