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
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Loader } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type ScheduleItem = {
    time: string;
    mon: React.ReactNode;
    tue: React.ReactNode;
    wed: React.ReactNode;
    thu: React.ReactNode;
    fri: React.ReactNode;
};

export default function TimetablePage() {
    const { firestore } = useFirebase();

    // State for filters
    const [programFilter, setProgramFilter] = React.useState('all');
    const [semesterFilter, setSemesterFilter] = React.useState('all');

    // 1. Fetch all published blocks
    const blocksQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'blocks'), where('status', '==', 'published'));
    }, [firestore]);
    const { data: blocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);
    
    // 2. Fetch all courses
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'courses');
    }, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const isLoading = isLoadingBlocks || isLoadingCourses;

    // Get unique programs and semesters for filters
    const { programs, semesters } = React.useMemo(() => {
        if (!courses) return { programs: [], semesters: [] };
        const programSet = new Set<string>();
        const semesterSet = new Set<number>();
        courses.forEach(course => {
            programSet.add(course.program);
            semesterSet.add(course.semester);
        });
        return { 
            programs: Array.from(programSet).sort(), 
            semesters: Array.from(semesterSet).sort((a,b) => a-b) 
        };
    }, [courses]);

    
    const weeklySchedule = React.useMemo(() => {
        if (!blocks || !courses) {
            return [];
        }

        const courseMap = new Map(courses.map(c => [c.id, { 
            code: c.code, 
            name: c.name, 
            program: c.program, 
            semester: c.semester 
        }]));
        
        const scheduleMap: { [key: string]: Partial<ScheduleItem> } = {};
        const allSlots = new Set<string>();

        const filteredCourses = courses.filter(course => 
            (programFilter === 'all' || course.program === programFilter) &&
            (semesterFilter === 'all' || course.semester === parseInt(semesterFilter))
        ).map(c => c.id);

        const filteredCourseIds = new Set(filteredCourses);

        const regularBlocks = blocks.filter(b => b.type === 'regular');

        regularBlocks.forEach(block => {
            if (block.slots) {
                block.slots.forEach((slot: string) => allSlots.add(slot));
            }

            if (block.roomAssignments) {
                for (const courseId in block.roomAssignments) {
                    if (filteredCourseIds.has(courseId)) {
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
                                (scheduleMap[slot][day] as any) = (
                                    <div className="flex flex-col text-xs">
                                        <span className="font-bold">{courseInfo.code}</span>
                                        <span className="text-muted-foreground">{roomInfo}</span>
                                    </div>
                                );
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

        return finalClassSchedule;

    }, [blocks, courses, programFilter, semesterFilter]);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Master Timetable</h1>
      </div>
        <Card>
            <CardHeader>
                <CardTitle>Weekly Class Schedule</CardTitle>
                <CardDescription>Master timetable for all published regular classes. Use the filters to narrow down the view.</CardDescription>
                 <div className="pt-4 flex flex-col md:flex-row gap-4">
                    <Select onValueChange={setProgramFilter} value={programFilter} disabled={isLoading}>
                        <SelectTrigger className="w-full md:w-[320px]">
                            <SelectValue placeholder={isLoadingCourses ? "Loading..." : "Filter by Program"} />
                        </SelectTrigger>
                        <SelectContent>
                             <SelectItem value="all">All Programs</SelectItem>
                             {programs.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select onValueChange={setSemesterFilter} value={semesterFilter} disabled={isLoading}>
                        <SelectTrigger className="w-full md:w-[200px]">
                            <SelectValue placeholder={isLoadingCourses ? "Loading..." : "Filter by Semester"} />
                        </SelectTrigger>
                        <SelectContent>
                             <SelectItem value="all">All Semesters</SelectItem>
                             {semesters.map(s => <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? <div className="flex justify-center p-8"><Loader className="animate-spin"/></div> :
                weeklySchedule.length === 0 ? <div className="text-center p-8 text-muted-foreground">No schedule data available for the selected filters.</div> :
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
                        {weeklySchedule.map((row) => (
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
    </>
  );
}
