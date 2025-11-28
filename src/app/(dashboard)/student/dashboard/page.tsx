import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  FileText,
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

const summaryCards = [
    { title: "Current GPA", value: "3.8", change: "+0.2 from last semester", icon: Target },
    { title: "Courses Enrolled", value: "5", change: "15 credits", icon: BookOpen },
    { title: "Attendance", value: "92%", change: "-3% from last month", icon: CheckSquare },
    { title: "Pending Assignments", value: "3", change: "Due this week", icon: FileText },
];

export default function StudentDashboard() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Student Dashboard</h1>
      </div>
      <div className="flex flex-1 rounded-lg" x-chunk="dashboard-01-chunk-0">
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
                    <TableCell>CS101</TableCell>
                    <TableCell>Lab 5: Linked Lists</TableCell>
                    <TableCell className="text-right">2024-10-28</TableCell>
                </TableRow>
                 <TableRow>
                    <TableCell>MA202</TableCell>
                    <TableCell>Problem Set 3</TableCell>
                    <TableCell className="text-right">2024-10-30</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell>PH105</TableCell>
                    <TableCell>Mid-term Exam</TableCell>
                    <TableCell className="text-right">2024-11-05</TableCell>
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
             <div className="flex items-start gap-4">
                <div className="rounded-md bg-muted p-2">
                    <BookOpen className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                    <p className="text-sm font-medium">CS101 Mid-term moved</p>
                    <p className="text-sm text-muted-foreground">The mid-term exam has been rescheduled to Nov 7th.</p>
                </div>
            </div>
             <div className="flex items-start gap-4">
                <div className="rounded-md bg-muted p-2">
                    <Users className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                    <p className="text-sm font-medium">Career Fair next week</p>
                    <p className="text-sm text-muted-foreground">Don't miss the annual career fair on campus.</p>
                </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
