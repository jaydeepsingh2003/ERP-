'use client';

import * as React from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  FileText,
  Loader,
  Target,
  Users,
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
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
import { useFirebase, useQuery, useMemoFirebase } from "@/firebase";
import { collection, query, where } from "firebase/firestore";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useRouter } from "next/navigation";

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  submitted: 'secondary',
  in_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

export default function StudentDashboard() {
  const { firestore, user } = useFirebase();
  const router = useRouter();

  // --- Application Data ---
  const applicationsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'applications'),
      where('studentRef', '==', user.uid)
    );
  }, [firestore, user]);
  const { data: applications, isLoading: isLoadingApplications, error: errorApplications } = useQuery(applicationsQuery);

  // --- Attendance Data ---
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // This is a placeholder for a more specific query, like querying a user's subcollection
    return query(collection(firestore, "attendance"));
  }, [firestore, user]);
  const { data: allAttendanceSessions, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);
  
  // --- Grade Data for GPA ---
  const gradesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'grades'), where('studentId', '==', user.uid));
  }, [firestore, user]);
  const { data: grades, isLoading: isLoadingGrades } = useQuery(gradesQuery);
  
  // --- Course Data for mapping ---
  const coursesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'courses');
  }, [firestore]);
  const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
  
  const courseMap = React.useMemo(() => {
    if (!courses) return new Map();
    return new Map(courses.map(c => [c.id, { name: c.name, code: c.code }]));
  }, [courses]);
  
  const studentEnrolledCourseIds = React.useMemo(() => {
      if (!grades) return [];
      return [...new Set(grades.map(g => g.courseId))];
  }, [grades]);
  
  // Fetch all assessments for the courses the student has grades in
  const assessmentsQuery = useMemoFirebase(() => {
    if (!firestore || studentEnrolledCourseIds.length === 0) return null;
    return query(collection(firestore, 'assessments'), where('courseId', 'in', studentEnrolledCourseIds));
  }, [firestore, studentEnrolledCourseIds]);
  const { data: assessments, isLoading: isLoadingAssessments } = useQuery(assessmentsQuery);


  const { overallPercentage, coursesAttended } = React.useMemo(() => {
    if (!user || !allAttendanceSessions) {
      return { overallPercentage: 0, coursesAttended: 0 };
    }

    let attendedCount = 0;
    let totalCount = 0;
    const studentCourses = new Set<string>();

    for (const session of allAttendanceSessions) {
      if (session.present && user.uid in session.present) {
        totalCount++;
        studentCourses.add(session.courseRef);
        if (session.present[user.uid]) {
          attendedCount++;
        }
      }
    }

    const percentage = totalCount > 0 ? Math.round((attendedCount / totalCount) * 100) : 0;
    return { overallPercentage: percentage, coursesAttended: studentCourses.size };
  }, [user, allAttendanceSessions]);

  const gpa = React.useMemo(() => {
    if (!grades || grades.length === 0) return "N/A";

    let totalPoints = 0;
    let totalCourses = 0;

    grades.forEach(grade => {
      const marks = [grade.ia1, grade.ia2, grade.lab].filter(m => typeof m === 'number');
      if (marks.length > 0) {
        const average = marks.reduce((sum, mark) => sum + mark, 0) / marks.length;
        // Simplified GPA conversion: 90+ -> 4.0, 80+ -> 3.0, etc.
        if (average >= 90) totalPoints += 4.0;
        else if (average >= 80) totalPoints += 3.0;
        else if (average >= 70) totalPoints += 2.0;
        else if (average >= 60) totalPoints += 1.0;
        totalCourses++;
      }
    });

    if (totalCourses === 0) return "N/A";

    return (totalPoints / totalCourses).toFixed(2);
  }, [grades]);
  
  const pendingAssignmentsCount = React.useMemo(() => {
    if (!assessments || !grades) return 0;
    
    let pendingCount = 0;
    assessments.forEach(assessment => {
        // Find if there's a grade entry for this student and this assessment's course
        const gradeForCourse = grades.find(g => g.studentId === user?.uid && g.courseId === assessment.courseId);
        
        // This is a simplified logic. We assume an assessment is pending if no grade of any kind exists for that course.
        // A more robust system would map assessments to specific grade fields (ia1, ia2, etc.)
        if (!gradeForCourse || (!gradeForCourse.ia1 && !gradeForCourse.ia2 && !gradeForCourse.lab)) {
            pendingCount++;
        }
    });
    
    return pendingCount;
}, [assessments, grades, user]);


  const summaryCards = [
      { title: "Current GPA", value: isLoadingGrades ? "..." : gpa, change: "Overall GPA", icon: Target },
      { title: "Courses Enrolled", value: isLoadingAttendance ? "..." : coursesAttended, change: "This semester", icon: BookOpen },
      { title: "Overall Attendance", value: isLoadingAttendance ? "..." : `${overallPercentage}%`, change: "All time", icon: CheckSquare },
      { title: "Pending Assignments", value: isLoadingAssessments ? "..." : pendingAssignmentsCount, change: "Across all courses", icon: FileText },
  ];

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Student Dashboard</h1>
      </div>
      
      <div className="flex flex-1 rounded-lg mt-6" x-chunk="dashboard-01-chunk-0">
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
                  <p className="text-xs text-muted-foreground">
                    {card.change}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
      </div>
      
      <div className="grid gap-4 md:gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center">
            <div className="grid gap-2">
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>
                Your application status at a glance.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Program</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingApplications ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center h-24">
                      <Loader className="mx-auto animate-spin text-primary"/>
                    </TableCell>
                  </TableRow>
                ) : errorApplications ? (
                   <TableRow>
                    <TableCell colSpan={3} className="text-center text-destructive">
                      Error loading applications.
                    </TableCell>
                  </TableRow>
                ) : !applications || applications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center">
                      No recent applications.
                       <Button asChild variant="link"><Link href="/#apply">Apply Now</Link></Button>
                    </TableCell>
                  </TableRow>
                ) : (
                  applications.map(app => (
                    <TableRow key={app.id}>
                      <TableCell className="font-medium">{app.formData?.program || 'N/A'}</TableCell>
                      <TableCell>
                         <Badge variant={statusVariant[app.status]}>{app.status.charAt(0).toUpperCase() + app.status.slice(1).replace('_', ' ')}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {app.submittedAt?.toDate ? format(app.submittedAt.toDate(), "PPP") : 'N/A'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Recent Grades</CardTitle>
                <CardDescription>A summary of your latest assessment marks.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Course</TableHead>
                            <TableHead className="text-center">IA 1</TableHead>
                            <TableHead className="text-center">IA 2</TableHead>
                            <TableHead className="text-center">Lab</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoadingGrades || isLoadingCourses ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center h-24">
                                    <Loader className="mx-auto animate-spin" />
                                </TableCell>
                            </TableRow>
                        ) : !grades || grades.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center text-muted-foreground">
                                    No grades have been entered yet.
                                </TableCell>
                            </TableRow>
                        ) : (
                            grades.slice(0, 5).map(grade => (
                                <TableRow key={grade.id}>
                                    <TableCell>
                                        <div className="font-medium">{courseMap.get(grade.courseId)?.code || 'N/A'}</div>
                                        <div className="text-xs text-muted-foreground">{courseMap.get(grade.courseId)?.name || 'Unknown Course'}</div>
                                    </TableCell>
                                    <TableCell className="text-center font-mono">{grade.ia1 ?? '-'}</TableCell>
                                    <TableCell className="text-center font-mono">{grade.ia2 ?? '-'}</TableCell>
                                    <TableCell className="text-center font-mono">{grade.lab ?? '-'}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>
    </>
  );
}
