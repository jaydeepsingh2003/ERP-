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
import { Button } from '@/components/ui/button';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Loader } from 'lucide-react';

export default function FacultyCoursesPage() {
  const { firestore, user } = useFirebase();

  const coursesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // This query assumes a 'facultyId' field on the course document.
    // This will need to be adjusted based on the final data model for course assignment.
    return query(
        collection(firestore, 'courses'), 
        where('facultyId', '==', user.uid)
    );
  }, [firestore, user]);

  const { data: myCourses, isLoading } = useQuery(coursesQuery);

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Courses</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Assigned Courses</CardTitle>
          <CardDescription>
            Here are the courses you are teaching this semester.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course Code</TableHead>
                <TableHead>Course Name</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Enrolled Students</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                 <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !myCourses || myCourses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    You are not assigned to any courses.
                  </TableCell>
                </TableRow>
              ) : (
                myCourses.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-medium">{course.code}</TableCell>
                    <TableCell>{course.name}</TableCell>
                    <TableCell>{course.credits}</TableCell>
                    <TableCell>{course.students || 0}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm">
                        View Roster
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
