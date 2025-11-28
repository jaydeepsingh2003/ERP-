'use client';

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

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  submitted: 'secondary',
  in_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

export default function StudentDashboard() {
  const { firestore, user } = useFirebase();

  const applicationsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'applications'),
      where('studentRef', '==', user.uid)
    );
  }, [firestore, user]);

  const { data: applications, isLoading: isLoadingApplications } = useQuery(applicationsQuery);
  const application = applications?.[0];

  const summaryCards: { title: string; value: string; change: string; icon: React.ElementType }[] = [];

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Student Dashboard</h1>
      </div>
      
      {isLoadingApplications ? (
        <Card>
          <CardContent className="p-6 flex items-center justify-center">
            <Loader className="h-6 w-6 animate-spin" />
            <p className="ml-2">Loading your application status...</p>
          </CardContent>
        </Card>
      ) : application ? (
        <Card>
          <CardHeader>
            <CardTitle>My Application Status</CardTitle>
            <CardDescription>
              Here is the current status of your admission application.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-lg font-semibold">
              {application.formData.program}
            </div>
            <Badge variant={statusVariant[application.status]} className="text-base">
              {application.status.charAt(0).toUpperCase() + application.status.slice(1).replace('_', ' ')}
            </Badge>
          </CardContent>
        </Card>
      ) : (
         <Alert>
          <FileText className="h-4 w-4" />
          <AlertTitle>No Application Found</AlertTitle>
          <AlertDescription>
            You haven't applied for admission yet. Start your application to see your status here.
             <Button asChild variant="link" className="p-1 h-auto">
              <Link href="/student/apply">Apply Now</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-1 rounded-lg mt-6" x-chunk="dashboard-01-chunk-0">
         {summaryCards.length > 0 ? (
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
         ) : (
            <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4 w-full">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Current GPA</CardTitle>
                        <Target className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">N/A</div><p className="text-xs text-muted-foreground">No data</p></CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Courses Enrolled</CardTitle>
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">0</div><p className="text-xs text-muted-foreground">Not enrolled</p></CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Attendance</CardTitle>
                        <CheckSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">N/A</div><p className="text-xs text-muted-foreground">No records</p></CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending Assignments</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent><div className="text-2xl font-bold">0</div><p className="text-xs text-muted-foreground">All clear!</p></CardContent>
                </Card>
            </div>
         )}
      </div>
      <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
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
