'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { format } from 'date-fns';

export default function StudentAttendancePage() {
  const { firestore, user } = useFirebase();

  // 1. Fetch all courses to create a lookup map
  const coursesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'courses');
  }, [firestore]);
  const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
  
  const courseMap = React.useMemo(() => {
    if (!courses) return new Map();
    return new Map(courses.map(course => [course.id, course.name]));
  }, [courses]);

  // 2. Fetch all attendance sessions
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'attendance');
  }, [firestore]);
  const { data: allAttendanceSessions, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);

  // 3. Process the attendance data for the current user
  const { overallPercentage, attendanceRecords } = React.useMemo(() => {
    if (!user || !allAttendanceSessions) {
      return { overallPercentage: 0, attendanceRecords: [] };
    }

    let attendedCount = 0;
    let totalCount = 0;
    const records: any[] = [];

    for (const session of allAttendanceSessions) {
      if (session.present && user.uid in session.present) {
        totalCount++;
        const isPresent = session.present[user.uid];
        if (isPresent) {
          attendedCount++;
        }
        
        records.push({
          id: session.id,
          date: session.date.toDate ? format(session.date.toDate(), 'PPP') : 'N/A',
          courseName: courseMap.get(session.courseRef) || 'Unknown Course',
          status: isPresent ? 'Present' : 'Absent',
        });
      }
    }
    
    records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const percentage = totalCount > 0 ? Math.round((attendedCount / totalCount) * 100) : 0;
    return { overallPercentage: percentage, attendanceRecords: records };
  }, [user, allAttendanceSessions, courseMap]);

  const isLoading = isLoadingAttendance || isLoadingCourses;

  const statusVariant: { [key: string]: 'default' | 'destructive' | 'outline' } = {
    Present: 'default',
    Absent: 'destructive',
    Late: 'outline',
  };

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Attendance</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Overall Attendance</CardTitle>
        </CardHeader>
        <CardContent>
           {isLoading ? (
             <div className="flex items-center justify-center h-10">
                <Loader className="animate-spin" />
             </div>
           ) : (
             <>
              <div className="flex items-center gap-4">
                <span className="text-4xl font-bold">{overallPercentage}%</span>
                <Progress value={overallPercentage} className="w-full" />
              </div>
              {overallPercentage < 75 && (
                <p className="text-sm text-destructive mt-2">
                  Your attendance is below the required 75%. Please attend all classes.
                </p>
              )}
             </>
           )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Attendance History</CardTitle>
          <CardDescription>
            A detailed record of your attendance for all courses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : attendanceRecords.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No attendance records found.
                  </TableCell>
                </TableRow>
              ) : (
                attendanceRecords.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.date}</TableCell>
                    <TableCell>{record.courseName}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[record.status]}>{record.status}</Badge>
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
