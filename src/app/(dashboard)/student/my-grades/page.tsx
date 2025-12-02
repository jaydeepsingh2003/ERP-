'use client';

import * as React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Loader, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Placeholder data - replace with actual data fetching
const placeholderGrades = [
    { id: '1', assessment: 'Quiz 1', marks: 85, maxMarks: 100, status: 'Graded' },
    { id: '2', assessment: 'Mid-Term', marks: 78, maxMarks: 100, status: 'Graded' },
    { id: '3', assessment: 'Assignment 1', marks: 42, maxMarks: 50, status: 'Graded' },
    { id: '4', assessment: 'Final Exam', marks: null, maxMarks: 100, status: 'Upcoming' },
];

const statusVariant: { [key: string]: 'default' | 'secondary' | 'outline' } = {
  Graded: 'default',
  Submitted: 'secondary',
  Upcoming: 'outline',
};

export default function StudentMyGradesPage() {
    const { firestore, user } = useFirebase();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);

    // 1. Fetch student's approved/enrolled applications to find their programs
    const applicationsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'applications'), 
            where('studentRef', '==', user.uid),
            where('status', 'in', ['admitted', 'enrolled'])
        );
    }, [firestore, user]);
    const { data: applications, isLoading: isLoadingApps } = useQuery(applicationsQuery);

    const approvedPrograms = React.useMemo(() => {
        if (!applications) return [];
        const programSet = new Set(applications.map(app => app.formData.program));
        return Array.from(programSet);
    }, [applications]);

    // 2. Fetch all courses that match the student's approved programs
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || approvedPrograms.length === 0) return null;
        return query(collection(firestore, 'courses'), where('program', 'in', approvedPrograms));
    }, [firestore, approvedPrograms]);
    const { data: enrolledCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
    
    const { chartData, averageScore } = React.useMemo(() => {
        if (!selectedCourseId) return { chartData: [], averageScore: 0 };

        const gradedAssessments = placeholderGrades.filter(g => g.status === 'Graded' && g.marks !== null);
        
        const dataForChart = gradedAssessments.map(g => ({
            name: g.assessment,
            score: Math.round((g.marks! / g.maxMarks) * 100),
        }));

        const totalPercentage = dataForChart.reduce((acc, item) => acc + item.score, 0);
        const avg = dataForChart.length > 0 ? Math.round(totalPercentage / dataForChart.length) : 0;

        return { chartData: dataForChart, averageScore: avg };
    }, [selectedCourseId]);


    const isLoading = isLoadingApps || isLoadingCourses;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Grades</h1>
      </div>

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Course Performance</CardTitle>
            <CardDescription>Your assessment scores for the selected course.</CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedCourseId ? (
                 <div className="flex h-[300px] flex-col items-center justify-center text-center text-muted-foreground">
                    <p>Select a course to see your performance chart.</p>
                </div>
            ) : (
                <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis unit="%" />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}/>
                    <Bar dataKey="score" fill="hsl(var(--primary))" name="Score" radius={[4, 4, 0, 0]} />
                </BarChart>
                </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
            <CardHeader>
                <CardTitle>Course Average</CardTitle>
                <CardDescription>Your average score in the selected course.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex h-full flex-col items-center justify-center">
                    {!selectedCourseId ? (
                        <p className="text-muted-foreground text-sm">Select a course to view average</p>
                    ) : (
                        <>
                         <div className="text-5xl font-bold">{averageScore}%</div>
                         <p className="text-xs text-muted-foreground mt-2">Based on all graded assessments</p>
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
      </div>

      <Card>
          <CardHeader>
            <CardTitle>Gradebook Details</CardTitle>
            <CardDescription>Select one of your enrolled courses to see your marks and assessment statuses.</CardDescription>
            <div className="pt-4">
               <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoading}>
                    <SelectTrigger className="w-full md:w-[320px]">
                        <SelectValue placeholder={isLoading ? "Loading courses..." : "Select a Course"} />
                    </SelectTrigger>
                    <SelectContent>
                        {isLoading ? (
                            <div className="flex items-center justify-center p-2"><Loader className="animate-spin h-4 w-4" /></div>
                        ) : enrolledCourses?.length === 0 ? (
                            <SelectItem value="none" disabled>No enrolled courses found</SelectItem>
                        ) : (
                            enrolledCourses?.map(course => (
                                <SelectItem key={course.id} value={course.id}>{course.code} - {course.name}</SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Marks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           Please select a course to view your grades.
                        </TableCell>
                    </TableRow>
                ) : placeholderGrades.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                           No grades have been posted for this course yet.
                        </TableCell>
                    </TableRow>
                ) : (
                    placeholderGrades.map((grade) => (
                        <TableRow key={grade.id}>
                            <TableCell className="font-medium">{grade.assessment}</TableCell>
                            <TableCell><Badge variant={statusVariant[grade.status]}>{grade.status}</Badge></TableCell>
                            <TableCell className="text-right">
                                {grade.marks !== null ? (
                                    <div className="flex items-center justify-end gap-2">
                                        <span>{grade.marks} / {grade.maxMarks}</span>
                                        <Progress value={(grade.marks / grade.maxMarks) * 100} className="w-24" />
                                    </div>
                                ) : (
                                    <span className="text-muted-foreground">-</span>
                                )}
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
