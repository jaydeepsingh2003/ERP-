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
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { format } from 'date-fns';

type ScheduleItem = {
    time: string;
    mon: string;
    tue: string;
    wed: string;
    thu: string;
    fri: string;
};

type ExamItem = {
    date: string;
    time: string;
    course: string;
    room: string;
};

export default function StudentSchedulePage() {
    const { firestore, user } = useFirebase();

    // 1. Fetch all published blocks
    const blocksQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'blocks'), where('status', '==', 'published'));
    }, [firestore]);
    const { data: blocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);
    
    // 2. Fetch all courses (to map courseId to course code/name)
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'courses');
    }, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    // 3. Fetch student's attendance to determine enrolled courses
    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'attendance');
    }, [firestore, user]);
    const { data: allAttendance, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);

    const isLoading = isLoadingBlocks || isLoadingCourses || isLoadingAttendance;
    
    const { classSchedule, examSchedule } = React.useMemo(() => {
        if (!blocks || !courses || !user || !allAttendance) {
            return { classSchedule: [], examSchedule: [] };
        }

        const courseMap = new Map(courses.map(c => [c.id, { code: c.code, name: c.name }]));
        const roomMap = new Map(); // Assuming rooms are identified by name/location string for now

        const enrolledCourseIds = new Set<string>();
        allAttendance.forEach(session => {
            if (session.present && user.uid in session.present) {
                enrolledCourseIds.add(session.courseRef);
            }
        });

        const regularBlocks = blocks.filter(b => b.type === 'regular');
        const examBlocks = blocks.filter(b => b.type === 'exam');
        
        // --- Process Class Schedule ---
        const scheduleMap: { [key: string]: Partial<ScheduleItem> } = {};
        const allSlots = new Set<string>();

        regularBlocks.forEach(block => {
            if (block.slots) {
                block.slots.forEach((slot: string) => allSlots.add(slot));
            }

            if (block.roomAssignments) {
                for (const courseId in block.roomAssignments) {
                    if (enrolledCourseIds.has(courseId)) {
                        const courseInfo = courseMap.get(courseId);
                        const roomInfo = block.roomAssignments[courseId];
                        
                        // This logic is a placeholder. A real implementation would need
                        // to know which day of the week each slot corresponds to.
                        // We will assume slots are unique and map them to days M-F for demo.
                        block.slots.forEach((slot: string, index: number) => {
                             if (!scheduleMap[slot]) {
                                scheduleMap[slot] = { time: slot };
                            }
                            const day = ['mon', 'tue', 'wed', 'thu', 'fri'][index % 5] as keyof ScheduleItem;
                            if (courseInfo) {
                                scheduleMap[slot][day] = `${courseInfo.code} (${roomInfo})`;
                            }
                        });
                    }
                }
            }
        });
        
        const finalClassSchedule: ScheduleItem[] = Array.from(allSlots).sort().map(slot => ({
            time: slot,
            mon: scheduleMap[slot]?.mon || '',
            tue: scheduleMap[slot]?.tue || '',
            wed: scheduleMap[slot]?.wed || '',
            thu: scheduleMap[slot]?.thu || '',
            fri: scheduleMap[slot]?.fri || '',
        }));

        // --- Process Exam Schedule ---
        const finalExamSchedule: ExamItem[] = [];
        examBlocks.forEach(block => {
             if (block.roomAssignments) {
                for (const courseId in block.roomAssignments) {
                    if (enrolledCourseIds.has(courseId)) {
                         const courseInfo = courseMap.get(courseId);
                         finalExamSchedule.push({
                            date: block.dateRange.start.toDate ? format(block.dateRange.start.toDate(), 'PPP') : 'N/A',
                            time: block.slots.join(', '),
                            course: courseInfo ? `${courseInfo.code} - ${courseInfo.name}` : 'Unknown Course',
                            room: block.roomAssignments[courseId]
                         });
                    }
                }
            }
        });


        return { classSchedule: finalClassSchedule, examSchedule: finalExamSchedule };

    }, [blocks, courses, allAttendance, user]);

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Schedule</h1>
      </div>

      <Tabs defaultValue="class">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="class">Class Schedule</TabsTrigger>
          <TabsTrigger value="exam">Exam Schedule</TabsTrigger>
        </TabsList>
        <TabsContent value="class">
            <Card>
                <CardHeader>
                    <CardTitle>Weekly Class Timetable</CardTitle>
                    <CardDescription>Your schedule for the current semester.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? <div className="flex justify-center p-8"><Loader className="animate-spin"/></div> :
                    classSchedule.length === 0 ? <div className="text-center p-8 text-muted-foreground">No class schedule published.</div> :
                    (
                        <Table>
                            <TableHeader>
                            <TableRow>
                                <TableHead className="w-[120px]">Time</TableHead>
                                <TableHead>Monday</TableHead>
                                <TableHead>Tuesday</TableHead>
                                <TableHead>Wednesday</TableHead>
                                <TableHead>Thursday</TableHead>
                                <TableHead>Friday</TableHead>
                            </TableRow>
                            </TableHeader>
                            <TableBody>
                            {classSchedule.map((row) => (
                                <TableRow key={row.time}>
                                <TableCell className="font-medium">{row.time}</TableCell>
                                <TableCell>{row.mon}</TableCell>
                                <TableCell>{row.tue}</TableCell>
                                <TableCell>{row.wed}</TableCell>
                                <TableCell>{row.thu}</TableCell>
                                <TableCell>{row.fri}</TableCell>
                                </TableRow>
                            ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
        <TabsContent value="exam">
            <Card>
                <CardHeader>
                    <CardTitle>Final Exam Schedule</CardTitle>
                    <CardDescription>Your final examination dates, times, and locations.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? <div className="flex justify-center p-8"><Loader className="animate-spin"/></div> :
                    examSchedule.length === 0 ? <div className="text-center p-8 text-muted-foreground">No exam schedule published.</div> :
                    (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Time</TableHead>
                                    <TableHead>Course</TableHead>
                                    <TableHead>Room(s)</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                            {examSchedule.map((exam) => (
                                <TableRow key={exam.course}>
                                <TableCell className="font-medium">{exam.date}</TableCell>
                                <TableCell>{exam.time}</TableCell>
                                <TableCell>{exam.course}</TableCell>
                                <TableCell><Badge variant="outline">{exam.room}</Badge></TableCell>
                                </TableRow>
                            ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
