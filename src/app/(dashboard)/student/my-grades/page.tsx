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
import { Loader, TrendingUp, TrendingDown, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function StudentMyGradesPage() {
    const { firestore, user } = useFirebase();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);

    // 1. Fetch student's approved/enrolled applications to find their programs
    const applicationsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'applications'), 
            where('studentRef', '==', user.uid),
            where('status', 'in', ['approved', 'admitted', 'enrolled'])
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
    
    // 3. Fetch assessments for the selected course
    const assessmentsQuery = useMemoFirebase(() => {
        if (!firestore || !selectedCourseId) return null;
        return query(collection(firestore, 'assessments'), where('courseId', '==', selectedCourseId));
    }, [firestore, selectedCourseId]);
    const { data: assessments, isLoading: isLoadingAssessments } = useQuery(assessmentsQuery);

    const gradesQuery = useMemoFirebase(() => {
        if (!firestore || !user || !selectedCourseId) return null;
        return query(collection(firestore, 'grades'), where('studentId', '==', user.uid), where('courseId', '==', selectedCourseId));
    }, [firestore, user, selectedCourseId]);
    const { data: grades, isLoading: isLoadingGrades } = useQuery(gradesQuery);
    
    const gradeData = grades?.[0]; // Assuming one grade document per student per course

    const chartData = React.useMemo(() => {
        if (!gradeData) return [];
        return [
            { name: 'IA 1', marks: gradeData.ia1 || 0 },
            { name: 'IA 2', marks: gradeData.ia2 || 0 },
            { name: 'Lab', marks: gradeData.lab || 0 },
        ].filter(item => item.marks > 0);
    }, [gradeData]);

    const averageScore = React.useMemo(() => {
        if (!gradeData || (!gradeData.ia1 && !gradeData.ia2)) return 0;
        const sum = (gradeData.ia1 || 0) + (gradeData.ia2 || 0);
        const count = (gradeData.ia1 ? 1 : 0) + (gradeData.ia2 ? 1 : 0);
        return count > 0 ? Math.round(sum / count) : 0;
    }, [gradeData]);
    
    const isLoading = isLoadingApps || isLoadingCourses || isLoadingAssessments || isLoadingGrades;

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Grades</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Gradebook Details</CardTitle>
            <CardDescription>Select one of your enrolled courses to see your marks and assessment statuses.</CardDescription>
            <div className="pt-4">
               <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoadingApps || isLoadingCourses}>
                    <SelectTrigger className="w-full md:w-[320px]">
                        <SelectValue placeholder={(isLoadingApps || isLoadingCourses) ? "Loading courses..." : "Select a Course"} />
                    </SelectTrigger>
                    <SelectContent>
                        {(isLoadingApps || isLoadingCourses) ? (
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
            {isLoadingGrades && selectedCourseId ? (
                <div className="flex justify-center p-8"><Loader className="animate-spin"/></div>
            ) : !selectedCourseId ? (
                <div className="text-center p-8 text-muted-foreground">Please select a course to view your grades.</div>
            ) : (
                <>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">IA Average</CardTitle>
                            <Star className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{averageScore || "N/A"}</div>
                            <p className="text-xs text-muted-foreground">Average of IA 1 & IA 2</p>
                        </CardContent>
                    </Card>
                    <Card className="md:col-span-1 lg:col-span-3">
                        <CardHeader>
                            <CardTitle className="text-base">Performance</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[100px]">
                            {chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData}>
                                        <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                                        <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}/>
                                        <Bar dataKey="marks" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-muted-foreground">No marks entered yet.</div>
                            )}
                        </CardContent>
                    </Card>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Assessment</TableHead>
                      <TableHead className="text-right">Marks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                       <TableRow>
                            <TableCell className="font-medium">Internal Assessment 1</TableCell>
                            <TableCell className="text-right font-mono">{gradeData?.ia1 ?? 'N/A'}</TableCell>
                       </TableRow>
                       <TableRow>
                            <TableCell className="font-medium">Internal Assessment 2</TableCell>
                            <TableCell className="text-right font-mono">{gradeData?.ia2 ?? 'N/A'}</TableCell>
                       </TableRow>
                        <TableRow>
                            <TableCell className="font-medium">Internal Lab Assessment</TableCell>
                            <TableCell className="text-right font-mono">{gradeData?.lab ?? 'N/A'}</TableCell>
                       </TableRow>
                  </TableBody>
                </Table>
                </>
            )}
          </CardContent>
        </Card>
    </>
  );
}
