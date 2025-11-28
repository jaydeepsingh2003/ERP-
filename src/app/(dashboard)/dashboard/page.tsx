'use client';

import * as React from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  FileText,
  Users,
} from "lucide-react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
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
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Loader, Bell } from 'lucide-react';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  submitted: 'secondary',
  in_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

function RecentApplicationRow({ application }: { application: any }) {
    const { data: applicant } = useQuery(useMemoFirebase(() => {
        if (!application.studentRef) return null;
        return query(collection(application.firestore, 'users'), where('uid', '==', application.studentRef));
    }, [application.studentRef, application.firestore]));

    const applicantName = applicant?.[0]?.displayName || 'Loading...';

    return (
        <TableRow>
            <TableCell>
                <div className="font-medium">{applicantName}</div>
                <div className="hidden text-sm text-muted-foreground md:inline">
                    {applicant?.[0]?.email}
                </div>
            </TableCell>
            <TableCell className="hidden xl:table-column">{application.formData?.program}</TableCell>
            <TableCell className="hidden xl:table-column">
                <Badge variant={statusVariant[application.status]}>{application.status.charAt(0).toUpperCase() + application.status.slice(1).replace('_', ' ')}</Badge>
            </TableCell>
            <TableCell className="text-right">
                {application.submittedAt?.toDate ? format(application.submittedAt.toDate(), "PPP") : 'N/A'}
            </TableCell>
        </TableRow>
    );
}

export default function Dashboard() {
    const { firestore } = useFirebase();

    // Query for summary card data
    const { data: users, isLoading: loadingUsers } = useQuery(useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]));
    const { data: applications, isLoading: loadingApplications } = useQuery(useMemoFirebase(() => firestore ? collection(firestore, 'applications') : null, [firestore]));
    const { data: courses, isLoading: loadingCourses } = useQuery(useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]));

    // Query for recent applications
    const recentApplicationsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'applications'), orderBy('submittedAt', 'desc'), limit(5));
    }, [firestore]);
    const { data: recentApplications, isLoading: loadingRecentApps } = useQuery(recentApplicationsQuery);

    // Query for recent notifications
    const notificationsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'notifications'), orderBy('createdAt', 'desc'), limit(5));
    }, [firestore]);
    const { data: recentNotifications, isLoading: loadingNotifications } = useQuery(notificationsQuery);

    const totalStudents = users?.filter(u => u.role === 'student').length || 0;
    const totalFaculty = users?.filter(u => u.role === 'faculty').length || 0;

    const summaryCards = [
        { title: 'Total Users', value: loadingUsers ? '...' : (users?.length || 0).toString(), change: `${totalStudents} students, ${totalFaculty} faculty`, icon: Users },
        { title: 'New Applications', value: loadingApplications ? '...' : (applications?.filter(a => a.status === 'submitted').length || 0).toString(), change: `Total: ${applications?.length || 0}`, icon: FileText },
        { title: 'Courses Offered', value: loadingCourses ? '...' : (courses?.length || 0).toString(), change: 'Across all programs', icon: BookOpen },
        { title: 'Faculty Members', value: loadingUsers ? '...' : totalFaculty.toString(), change: 'Active this semester', icon: Users },
    ];

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Dashboard</h1>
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
                  <TableHead>Student</TableHead>
                  <TableHead className="hidden xl:table-column">
                    Program
                  </TableHead>
                  <TableHead className="hidden xl:table-column">
                    Status
                  </TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingRecentApps ? (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24"><Loader className="mx-auto animate-spin" /></TableCell>
                    </TableRow>
                ) : !recentApplications || recentApplications.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center">No recent applications.</TableCell>
                    </TableRow>
                ) : (
                    recentApplications.map(app => <RecentApplicationRow key={app.id} application={{...app, firestore}} />)
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              An overview of recent system notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {loadingNotifications ? (
                <div className="flex items-center justify-center text-sm text-muted-foreground p-8"><Loader className="animate-spin" /></div>
            ) : !recentNotifications || recentNotifications.length === 0 ? (
                <div className="flex items-center justify-center text-sm text-muted-foreground p-8">
                No recent activity.
                </div>
            ) : (
                recentNotifications.map(notif => (
                    <div key={notif.id} className="flex items-center gap-4">
                        <div className="bg-primary/10 p-2 rounded-full">
                           <Bell className="h-5 w-5 text-primary" />
                        </div>
                        <div className="grid gap-1 text-sm">
                            <p className="font-medium">{notif.message}</p>
                            <p className="text-xs text-muted-foreground">
                                {notif.createdAt?.toDate ? formatDistanceToNow(notif.createdAt.toDate(), { addSuffix: true }) : 'just now'}
                            </p>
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
