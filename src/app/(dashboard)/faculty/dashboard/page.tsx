'use client';

import * as React from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  FileText,
  Loader,
  Sparkles,
  Target,
  Users,
  GitPullRequest,
} from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useFirebase, useQuery, useDoc, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, where, doc, getDocs } from 'firebase/firestore';


const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  pending: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

export default function FacultyDashboard() {
    const { firestore, user } = useFirebase();

    // 1. Fetch faculty profile to get assigned courses
    const facultyProfileRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'faculties', user.uid);
    }, [firestore, user]);
    const { data: facultyProfile, isLoading: isLoadingFaculty } = useDoc(facultyProfileRef);
    const assignedCourseIds = facultyProfile?.courses || [];

    // 2. Fetch assigned courses
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || assignedCourseIds.length === 0) return null;
        return query(collection(firestore, 'courses'), where('__name__', 'in', assignedCourseIds));
    }, [firestore, assignedCourseIds]);
    const { data: assignedCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    // 3. Fetch students for each course to get a total count
    const { data: students, isLoading: isLoadingStudents } = useQuery(useMemoFirebase(() => {
        if (!firestore || !assignedCourses) return null;
        const programNames = [...new Set(assignedCourses.map(c => c.program))];
        if (programNames.length === 0) return null;
        return query(collection(firestore, 'students'), where('program', 'in', programNames));
    }, [firestore, assignedCourses]));


    // 4. Fetch attendance data for assigned courses
    const { data: attendanceData, isLoading: isLoadingAttendance } = useQuery(useMemoFirebase(() => {
        if (!firestore || assignedCourseIds.length === 0) return null;
        return query(collection(firestore, 'attendance'), where('courseRef', 'in', assignedCourseIds));
    }, [firestore, assignedCourseIds]));

    // 5. Fetch timetable requests made by this faculty
    const { data: timetableRequests, isLoading: isLoadingRequests } = useQuery(useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'timetableRequests'), where('by', '==', user.uid));
    }, [firestore, user]));

    const courseMap = React.useMemo(() => {
        if (!assignedCourses) return new Map();
        return new Map(assignedCourses.map(c => [c.id, c]));
    }, [assignedCourses]);

    const studentCountPerCourse = React.useMemo(() => {
        if (!students || !assignedCourses) return new Map();
        const countMap = new Map<string, number>();
        assignedCourses.forEach(course => {
            const count = students.filter(s => s.program === course.program).length;
            countMap.set(course.id, count);
        });
        return countMap;
    }, [students, assignedCourses]);

    const { avgAttendance, totalStudents } = React.useMemo(() => {
        if (!attendanceData || attendanceData.length === 0) return { avgAttendance: 0, totalStudents: 0 };
        let totalPresent = 0;
        let totalPossible = 0;
        
        attendanceData.forEach(session => {
            const studentIds = Object.keys(session.present);
            totalPossible += studentIds.length;
            studentIds.forEach(id => {
                if (session.present[id]) {
                    totalPresent++;
                }
            });
        });
        
        const totalStudentCount = Array.from(studentCountPerCourse.values()).reduce((acc, count) => acc + count, 0);

        return {
            avgAttendance: totalPossible > 0 ? Math.round((totalPresent / totalPossible) * 100) : 0,
            totalStudents: totalStudentCount
        };
    }, [attendanceData, studentCountPerCourse]);

    const isLoading = isLoadingFaculty || isLoadingCourses || isLoadingStudents || isLoadingAttendance || isLoadingRequests;

    const summaryCards = [
        { title: 'Courses Assigned', value: isLoading ? '...' : assignedCourseIds.length, icon: BookOpen },
        { title: 'Total Students', value: isLoading ? '...' : totalStudents, icon: Users },
        { title: 'Avg. Attendance', value: isLoading ? '...' : `${avgAttendance}%`, icon: CheckSquare },
        { title: 'Pending Requests', value: isLoading ? '...' : timetableRequests?.filter(r => r.status === 'pending').length || 0, icon: GitPullRequest },
    ];


  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Faculty Dashboard</h1>
      </div>
       <div className="flex flex-1 rounded-lg mt-4" x-chunk="dashboard-01-chunk-0">
          <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4 w-full">
            {summaryCards.map((card, index) => (
              <Card key={index}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {card.title}
                  </CardTitle>
                  <card.icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{card.value}</div>
                </CardContent>
              </Card>
            ))}
          </div>
      </div>
      <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center">
            <div className="grid gap-2">
              <CardTitle>My Courses</CardTitle>
              <CardDescription>
                An overview of the courses you are teaching this semester.
              </CardDescription>
            </div>
            <Button asChild size="sm" className="ml-auto gap-1">
              <Link href="/faculty/courses">
                Manage Enrollments
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course Code</TableHead>
                  <TableHead>Course Name</TableHead>
                  <TableHead>Program</TableHead>
                  <TableHead className="text-right">Enrolled Students</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingCourses ? (
                     <TableRow>
                        <TableCell colSpan={4} className="text-center h-24"><Loader className="mx-auto animate-spin"/></TableCell>
                    </TableRow>
                ) : !assignedCourses || assignedCourses.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">No courses assigned.</TableCell>
                    </TableRow>
                ) : (
                    assignedCourses.map(course => (
                        <TableRow key={course.id}>
                            <TableCell>{course.code}</TableCell>
                            <TableCell>{course.name}</TableCell>
                            <TableCell>{course.program}</TableCell>
                            <TableCell className="text-right">{studentCountPerCourse.get(course.id) || 0}</TableCell>
                        </TableRow>
                    ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Timetable Requests</CardTitle>
            <CardDescription>
              A log of your recent schedule change requests.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {isLoadingRequests ? <div className="flex justify-center p-4"><Loader className="animate-spin"/></div> :
             !timetableRequests || timetableRequests.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No recent requests.</div>
            ) : (
                timetableRequests.slice(0, 5).map(request => (
                    <div key={request.id} className="flex items-start gap-4 text-sm">
                        <div className="grid gap-1">
                            <p className="font-medium">Request for {request.reason}</p>
                            <p className="text-xs text-muted-foreground">{Object.keys(request.proposedTimetable).length} slots proposed</p>
                        </div>
                        <div className="ml-auto">
                             <Badge variant={statusVariant[request.status]}>{request.status}</Badge>
                        </div>
                    </div>
                ))
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
