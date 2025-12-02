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
import { useFirebase, useQuery, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { format } from 'date-fns';

type ScheduleItem = {
    time: string;
    mon: React.ReactNode;
    tue: React.ReactNode;
    wed: React.ReactNode;
    thu: React.ReactNode;
    fri: React.ReactNode;
    sat: React.ReactNode;
};

type ExamItem = {
    date: string;
    time: string;
    course: string;
    room: string;
};

const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

export default function StudentSchedulePage() {
    const { firestore, user } = useFirebase();

    // Fetch student profile to get program
    const studentProfileRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'students', user.uid);
    }, [firestore, user]);
    const { data: studentProfile, isLoading: isLoadingProfile } = useDoc(studentProfileRef);
    const studentProgram = studentProfile?.program;

    // Fetch all published blocks
    const blocksQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'blocks'), where('status', '==', 'published'));
    }, [firestore]);
    const { data: blocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);
    
    // Fetch all timetables
    const timetablesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'timetables');
    }, [firestore]);
    const { data: timetables, isLoading: isLoadingTimetables } = useQuery(timetablesQuery);

    // Fetch all courses that match the student's program
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || !studentProgram) return null;
        return query(collection(firestore, 'courses'), where('program', '==', studentProgram));
    }, [firestore, studentProgram]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const isLoading = isLoadingProfile || isLoadingBlocks || isLoadingCourses || isLoadingTimetables;
    
    const { classSchedule, examSchedule } = React.useMemo(() => {
        if (!blocks || !courses || !timetables) {
            return { classSchedule: [], examSchedule: [] };
        }

        const courseMap = new Map(courses.map(c => [c.id, { code: c.code, name: c.name }]));
        const enrolledCourseIds = new Set(courses.map(c => c.id));
        
        // --- Process Class Schedule from Timetables ---
        const scheduleMap: { [key: string]: { [day: string]: { courseCode: string, room: string }[] } } = {};
        const allSlots = new Set<string>();

        const studentTimetables = timetables.filter(t => enrolledCourseIds.has(t.courseId));

        studentTimetables.forEach(entry => {
            const courseInfo = courseMap.get(entry.courseId);
            if (!courseInfo) return;

            allSlots.add(entry.timeSlot);
            if (!scheduleMap[entry.timeSlot]) scheduleMap[entry.timeSlot] = {};

            const dayKey = entry.day.toLowerCase();
            if (!scheduleMap[entry.timeSlot][dayKey]) {
                scheduleMap[entry.timeSlot][dayKey] = [];
            }
            scheduleMap[entry.timeSlot][dayKey].push({ courseCode: courseInfo.code, room: entry.roomId });
        });

        const finalClassSchedule: ScheduleItem[] = Array.from(allSlots).sort().map(slot => ({
            time: slot,
            mon: scheduleMap[slot]?.['monday']?.map(c => <div key={c.courseCode}>{c.courseCode} ({c.room})</div>) || '',
            tue: scheduleMap[slot]?.['tuesday']?.map(c => <div key={c.courseCode}>{c.courseCode} ({c.room})</div>) || '',
            wed: scheduleMap[slot]?.['wednesday']?.map(c => <div key={c.courseCode}>{c.courseCode} ({c.room})</div>) || '',
            thu: scheduleMap[slot]?.['thursday']?.map(c => <div key={c.courseCode}>{c.courseCode} ({c.room})</div>) || '',
            fri: scheduleMap[slot]?.['friday']?.map(c => <div key={c.courseCode}>{c.courseCode} ({c.room})</div>) || '',
            sat: scheduleMap[slot]?.['saturday']?.map(c => <div key={c.courseCode}>{c.courseCode} ({c.room})</div>) || '',
        }));
        
        // --- Process Exam Schedule ---
        const examBlocks = blocks.filter(b => b.type === 'exam');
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

    }, [blocks, courses, studentProgram, timetables]);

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
                    classSchedule.length === 0 ? <div className="text-center p-8 text-muted-foreground">No class schedule published for your program.</div> :
                    (
                        <Table>
                            <TableHeader>
                            <TableRow>
                                <TableHead className="w-[120px]">Time</TableHead>
                                {daysOfWeek.map(day => <TableHead key={day} className="capitalize">{day}</TableHead>)}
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
                                <TableCell>{row.sat}</TableCell>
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
                            {examSchedule.map((exam, index) => (
                                <TableRow key={index}>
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
