'use client';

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

const myCourses = [
    { code: 'CS101', name: 'Introduction to Programming', credits: 3, students: 45 },
    { code: 'CS305', name: 'Data Structures & Algorithms', credits: 4, students: 35 },
    { code: 'SE401', name: 'Software Engineering', credits: 3, students: 40 },
    { code: 'MA202', name: 'Linear Algebra', credits: 3, students: 50 },
]

export default function FacultyCoursesPage() {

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
              {myCourses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    You are not assigned to any courses.
                  </TableCell>
                </TableRow>
              ) : (
                myCourses.map((course) => (
                  <TableRow key={course.code}>
                    <TableCell className="font-medium">{course.code}</TableCell>
                    <TableCell>{course.name}</TableCell>
                    <TableCell>{course.credits}</TableCell>
                    <TableCell>{course.students}</TableCell>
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
