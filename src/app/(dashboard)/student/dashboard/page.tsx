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
      
      <div className="grid grid-cols-1 gap-6">
        <div className="col-span-full">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between w-full">
                <h3 className="text-lg font-semibold">Your Applications</h3>
                <Button asChild size="sm" className="ml-auto gap-1">
                  <Link href="/admissions">
                    View All
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {isLoadingApplications ? (
                <div className="p-6 flex items-center justify-center">
                  <Loader className="h-6 w-6 animate-spin" />
                </div>

              ) : errorApplications ? (
                <div className="p-6">
                  <div className="text-sm text-red-600">Error loading applications: {errorApplications.message}</div>
                </div>

              ) : !applications || applications.length === 0 ? (
                <div className="p-6">
                  <div className="text-sm text-slate-600">You have no applications yet.</div>
                  <div className="mt-3">
                     <Button asChild variant="default">
                      <Link href="/#apply">Apply Now</Link>
                    </Button>
                  </div>
                </div>

              ) : (
                <div className="divide-y">
                  {applications.map((app) => (
                    <div key={app.id} className="p-4 flex items-start justify-between">
                      <div>
                        <div className="text-sm font-medium">{app.formData?.program || "Application"}</div>
                        <Badge variant={statusVariant[app.status]} className="mt-1">{app.status.charAt(0).toUpperCase() + app.status.slice(1).replace('_', ' ')}</Badge>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">
                          {app.submittedAt?.toDate ? format(app.submittedAt.toDate(), "PP") : ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3 mt-6">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center">
            <div className="grid gap-2">
              <CardTitle>Upcoming Deadlines</CardTitle>
              <CardDescription>
                Assignments and exams that are due soon.
              </CardDescription>
            </div>
            <Button asChild size="sm" className="ml-auto gap-1">
              <Link href="#">
                View All
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead className="text-right">Due Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                        No upcoming deadlines.
                    </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Announcements</CardTitle>
            <CardDescription>
              Updates from your courses and the university.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="text-center text-muted-foreground py-8">
                No recent announcements.
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
