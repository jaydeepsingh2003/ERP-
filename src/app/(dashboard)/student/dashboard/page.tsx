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
  

  const summaryCards = [
      { title: "Current GPA", value: "N/A", change: "No data", icon: Target },
      { title: "Courses Enrolled", value: isLoadingAttendance ? "..." : coursesAttended, change: "This semester", icon: BookOpen },
      { title: "Overall Attendance", value: isLoadingAttendance ? "..." : `${overallPercentage}%`, change: "All time", icon: CheckSquare },
      { title: "Pending Assignments", value: "0", change: "All clear!", icon: FileText },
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
      
      <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center">
            <div className="grid gap-2">
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>
                A list of recent student applications for admission.
              </CardDescription>
            </div>
            <Button asChild size="sm" className="ml-auto gap-1">
              <Link href="/admissions">
                View All
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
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
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              An overview of recent user actions in the system.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-8">
            <div className="flex items-center justify-center text-sm text-muted-foreground py-10">
              No recent activity.
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
