import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  FileText,
  Users,
} from "lucide-react";
import Link from "next/link";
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

const summaryCards = [
    { title: "Courses Assigned", value: "4", change: "1 active", icon: BookOpen },
    { title: "Total Students", value: "120", change: "Across all courses", icon: Users },
    { title: "Avg. Attendance", value: "85%", change: "-2% this week", icon: CheckSquare },
    { title: "Assignments to Grade", value: "15", change: "3 new submissions", icon: FileText },
];

export default function FacultyDashboard() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Faculty Dashboard</h1>
      </div>
      <div className="flex flex-1 rounded-lg">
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
              <CardTitle>My Courses</CardTitle>
              <CardDescription>
                An overview of the courses you are teaching.
              </CardDescription>
            </div>
            <Button asChild size="sm" className="ml-auto gap-1">
              <Link href="/faculty/courses">
                Manage Courses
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
                  <TableHead className="text-right">Enrolled Students</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 <TableRow>
                    <TableCell>CS101</TableCell>
                    <TableCell>Introduction to Programming</TableCell>
                    <TableCell className="text-right">45</TableCell>
                </TableRow>
                 <TableRow>
                    <TableCell>CS305</TableCell>
                    <TableCell>Data Structures & Algorithms</TableCell>
                    <TableCell className="text-right">35</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell>SE401</TableCell>
                    <TableCell>Software Engineering</TableCell>
                    <TableCell className="text-right">40</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Recent student submissions and system notifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
             <div className="flex items-start gap-4">
                <div className="rounded-md bg-muted p-2">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                    <p className="text-sm font-medium">New Submission in CS101</p>
                    <p className="text-sm text-muted-foreground">Jane Doe submitted "Lab 5".</p>
                </div>
            </div>
             <div className="flex items-start gap-4">
                <div className="rounded-md bg-muted p-2">
                    <Activity className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                    <p className="text-sm font-medium">Attendance Flagged</p>
                    <p className="text-sm text-muted-foreground">Attendance for CS305 on Oct 26 is low.</p>
                </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
