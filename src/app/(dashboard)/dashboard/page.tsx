'use client';

import * as React from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  FileText,
  Users,
  GitPullRequest,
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
import { Loader } from 'lucide-react';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  submitted: 'secondary',
  in_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

function RecentApplicationRow({ application }: { application: any }) {
    const { data: applicant } = useQuery(useMemoFirebase(() => {
        if (!application.studentRef || !application.firestore) return null;
        return query(collection(application.firestore, 'users'), where('uid', '==', application.studentRef), limit(1));
    }, [application.studentRef, application.firestore]));

    const applicantName = applicant?.[0]?.displayName || 'Loading...';
    const applicantEmail = applicant?.[0]?.email || '';

    return (
        <TableRow>
            <TableCell>
                <div className="font-medium">{applicantName}</div>
                <div className="hidden text-sm text-muted-foreground md:inline">
                    {applicantEmail}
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

    // --- Query for summary card data ---
    const { data: users, isLoading: loadingUsers } = useQuery(useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]));
    const { data: applications, isLoading: loadingApplications } = useQuery(useMemoFirebase(() => firestore ? collection(firestore, 'applications') : null, [firestore]));
    const { data: courses, isLoading: loadingCourses } = useQuery(useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]));
    
    // --- Query for pending timetable requests ---
    const timetableRequestsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'timetableRequests'), where('status', '==', 'pending'), limit(5));
    }, [firestore]);
    const { data: pendingRequests, isLoading: loadingRequests } = useQuery(timetableRequestsQuery);

    // --- Query for recent applications ---
    const recentApplicationsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'applications'), orderBy('submittedAt', 'desc'), limit(5));
    }, [firestore]);
    const { data: recentApplications, isLoading: loadingRecentApps } = useQuery(recentApplicationsQuery);

    const totalStudents = users?.filter(u => u.role === 'student').length || 0;
    const totalFaculty = users?.filter(u => u.role === 'faculty').length || 0;
    
    const facultyMap = React.useMemo(() => {
        if (!users) return new Map();
        return new Map(users.filter(u => u.role === 'faculty').map(u => [u.uid, u]));
    }, [users]);

    const summaryCards = [
        { title: 'Total Students', value: loadingUsers ? '...' : totalStudents.toString(), icon: Users },
        { title: 'Total Faculty', value: loadingUsers ? '...' : totalFaculty.toString(), icon: Users },
        { title: 'New Applications', value: loadingApplications ? '...' : (applications?.filter(a => a.status === 'submitted').length || 0).toString(), icon: FileText },
        { title: 'Pending Requests', value: loadingRequests ? '...' : (pendingRequests?.length || 0).toString(), icon: GitPullRequest },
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
            <CardTitle>Pending Timetable Requests</CardTitle>
            <CardDescription>
              Faculty requests awaiting your review.
            </CardDescription>
             <Button asChild size="sm" className="ml-auto gap-1">
              <Link href="/timetable-requests">
                View All
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4">
            {loadingRequests || loadingUsers ? (
                <div className="flex items-center justify-center text-sm text-muted-foreground p-8"><Loader className="animate-spin" /></div>
            ) : !pendingRequests || pendingRequests.length === 0 ? (
                <div className="flex items-center justify-center text-sm text-muted-foreground p-8">
                No pending requests.
                </div>
            ) : (
                <div className="space-y-4">
                    {pendingRequests.map(request => {
                        const faculty = facultyMap.get(request.by);
                        return (
                            <div key={request.id} className="flex items-center gap-4">
                                <Avatar className="h-9 w-9">
                                    <AvatarImage src={faculty?.photoURL} alt="Avatar" />
                                    <AvatarFallback>{faculty?.displayName?.charAt(0) || 'F'}</AvatarFallback>
                                </Avatar>
                                <div className="grid gap-1 text-sm">
                                    <p className="font-medium">{faculty?.displayName}</p>
                                    <p className="text-xs text-muted-foreground">{request.preferredSlots.join(', ')}</p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
