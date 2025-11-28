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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { format } from 'date-fns';
import { Loader, TrendingDown, TrendingUp, Percent } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

type DailyAttendance = {
    name: string;
    Present: number;
    Absent: number;
}

type CourseAttendance = {
    id: string;
    name: string;
    code: string;
    present: number;
    total: number;
    percentage: number;
}

export default function AttendancePage() {
    const { firestore } = useFirebase();

    const coursesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'courses');
    }, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
    
    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'attendance');
    }, [firestore]);
    const { data: allAttendance, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);


    const { 
        dailyData, 
        courseData, 
        overallPercentage, 
        absencesToday 
    } = React.useMemo(() => {
        if (!allAttendance || !courses) return { dailyData: [], courseData: [], overallPercentage: 0, absencesToday: 0 };
        
        const courseMap = new Map(courses.map(c => [c.id, { name: c.name, code: c.code }]));
        
        let totalPresent = 0;
        let totalStudents = 0;

        const dailyCounts: { [date: string]: { Present: number; Absent: number } } = {};
        const courseCounts: { [courseId: string]: { present: number; total: number } } = {};
        let todayAbsences = 0;
        const todayStr = format(new Date(), 'yyyy-MM-dd');

        for (const session of allAttendance) {
            const dateStr = session.date?.toDate ? format(session.date.toDate(), 'yyyy-MM-dd') : 'unknown';

            if (!dailyCounts[dateStr]) {
                dailyCounts[dateStr] = { Present: 0, Absent: 0 };
            }
             if (!courseCounts[session.courseRef]) {
                courseCounts[session.courseRef] = { present: 0, total: 0 };
            }

            for (const studentId in session.present) {
                totalStudents++;
                courseCounts[session.courseRef].total++;

                if (session.present[studentId]) {
                    totalPresent++;
                    dailyCounts[dateStr].Present++;
                    courseCounts[session.courseRef].present++;
                } else {
                    dailyCounts[dateStr].Absent++;
                     if (dateStr === todayStr) {
                        todayAbsences++;
                    }
                }
            }
        }
        
        const dailyChartData = Object.entries(dailyCounts)
            .map(([date, counts]) => ({ name: format(new Date(date), 'MMM d'), ...counts }))
            .sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());

        const courseTableData: CourseAttendance[] = Object.entries(courseCounts).map(([courseId, counts]) => {
            const courseInfo = courseMap.get(courseId);
            const percentage = counts.total > 0 ? Math.round((counts.present / counts.total) * 100) : 0;
            return {
                id: courseId,
                name: courseInfo?.name || 'Unknown Course',
                code: courseInfo?.code || 'N/A',
                present: counts.present,
                total: counts.total,
                percentage: percentage,
            };
        });

        const overall = totalStudents > 0 ? Math.round((totalPresent / totalStudents) * 100) : 0;

        return { 
            dailyData: dailyChartData, 
            courseData: courseTableData,
            overallPercentage: overall,
            absencesToday: todayAbsences
        };

    }, [allAttendance, courses]);

    const isLoading = isLoadingAttendance || isLoadingCourses;


  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Attendance Analytics</h1>
      </div>

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Overall Attendance</CardTitle>
                    <Percent className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    {isLoading ? <Loader className="h-6 w-6 animate-spin"/> :
                        <>
                            <div className="text-2xl font-bold">{overallPercentage}%</div>
                            <p className="text-xs text-muted-foreground">Across all courses and students</p>
                        </>
                    }
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Absences Today</CardTitle>
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                     {isLoading ? <Loader className="h-6 w-6 animate-spin"/> :
                        <>
                            <div className="text-2xl font-bold">{absencesToday}</div>
                            <p className="text-xs text-muted-foreground">{format(new Date(), 'PPP')}</p>
                        </>
                    }
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Best Performing Course</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                     {isLoading ? <Loader className="h-6 w-6 animate-spin"/> :
                        <>
                            <div className="text-2xl font-bold">{courseData.sort((a,b) => b.percentage - a.percentage)[0]?.code || 'N/A'}</div>
                            <p className="text-xs text-muted-foreground">with {courseData[0]?.percentage || 0}% attendance</p>
                        </>
                    }
                </CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Lowest Performing Course</CardTitle>
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    {isLoading ? <Loader className="h-6 w-6 animate-spin"/> :
                        <>
                            <div className="text-2xl font-bold">{courseData.sort((a,b) => a.percentage - b.percentage)[0]?.code || 'N/A'}</div>
                            <p className="text-xs text-muted-foreground">with {courseData[0]?.percentage || 0}% attendance</p>
                        </>
                    }
                </CardContent>
            </Card>
       </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Attendance Trends</CardTitle>
            <CardDescription>Daily attendance summary for all classes.</CardDescription>
          </CardHeader>
          <CardContent>
             {isLoading ? <div className="flex justify-center items-center h-[300px]"><Loader className="h-8 w-8 animate-spin"/></div> :
             dailyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                    data={dailyData}
                    margin={{
                        top: 5,
                        right: 20,
                        left: -10,
                        bottom: 5,
                    }}
                    >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'hsl(var(--card))',
                            borderColor: 'hsl(var(--border))'
                        }}
                    />
                    <Legend />
                    <Bar dataKey="Present" fill="hsl(var(--primary))" />
                    <Bar dataKey="Absent" fill="hsl(var(--destructive))" />
                    </BarChart>
                </ResponsiveContainer>
             ) : (
                <div className="text-center text-muted-foreground p-8 h-[300px] flex items-center justify-center">
                    No attendance data to display.
                </div>
             )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Attendance by Course</CardTitle>
            <CardDescription>Breakdown of attendance rates per course.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead className="text-right">Attendance %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                    <TableRow><TableCell colSpan={2} className="text-center h-24"><Loader className="mx-auto animate-spin"/></TableCell></TableRow>
                ) : courseData.length > 0 ? (
                    courseData.map((course) => (
                    <TableRow key={course.id}>
                        <TableCell>
                            <div className="font-medium">{course.code}</div>
                            <div className="text-xs text-muted-foreground">{course.name}</div>
                        </TableCell>
                        <TableCell className="text-right">
                           <div className="flex items-center justify-end gap-2">
                            <span>{course.percentage}%</span>
                            <Progress value={course.percentage} className="w-20" />
                           </div>
                        </TableCell>
                    </TableRow>
                    ))
                ) : (
                     <TableRow><TableCell colSpan={2} className="text-center h-24">No course data available.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

    