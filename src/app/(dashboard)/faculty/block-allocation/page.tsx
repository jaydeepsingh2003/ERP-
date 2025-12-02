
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

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  draft: 'secondary',
  published: 'default',
  archived: 'outline',
};

export default function FacultyBlockAllocationPage() {
    const { firestore, user } = useFirebase();

    // 1. Fetch faculty's timetable
    const timetableQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'timetables'), where('facultyId', '==', user.uid));
    }, [firestore, user]);
    const { data: facultyTimetable, isLoading: isLoadingTimetable } = useQuery(timetableQuery);
    
    // 2. Fetch all published blocks
    const blocksQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'blocks'), where('status', '==', 'published'));
    }, [firestore]);
    const { data: blocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);
    
    // 3. Fetch courses to get names/codes
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'courses');
    }, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const isLoading = isLoadingTimetable || isLoadingBlocks || isLoadingCourses;

    const { regularBlocks, examBlocks } = React.useMemo(() => {
        if (isLoading || !facultyTimetable || !blocks || !courses) {
            return { regularBlocks: [], examBlocks: [] };
        }
        
        const facultyCourseIds = new Set(facultyTimetable.map(item => item.courseId));
        const courseMap = new Map(courses.map(c => [c.id, c]));

        const assignedRegularBlocks: any[] = [];
        const assignedExamBlocks: any[] = [];

        blocks.forEach(block => {
            const assignedCoursesInBlock = [];
            if (block.roomAssignments) {
                for (const courseId in block.roomAssignments) {
                    if (facultyCourseIds.has(courseId)) {
                        const courseInfo = courseMap.get(courseId);
                        if (courseInfo) {
                           assignedCoursesInBlock.push(courseInfo);
                        }
                    }
                }
            }
            
            if (assignedCoursesInBlock.length > 0) {
                const blockWithCourses = { ...block, assignedCourses: assignedCoursesInBlock };
                if (block.type === 'regular') {
                    assignedRegularBlocks.push(blockWithCourses);
                } else if (block.type === 'exam') {
                    assignedExamBlocks.push(blockWithCourses);
                }
            }
        });

        return { regularBlocks: assignedRegularBlocks, examBlocks: assignedExamBlocks };
    }, [isLoading, facultyTimetable, blocks, courses]);


  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Block Allocation</h1>
      </div>
       <Card>
        <CardHeader>
            <CardTitle>My Allocated Blocks</CardTitle>
            <CardDescription>
                These are the published scheduling blocks where you are assigned to teach one or more courses.
            </CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading ? <div className="flex justify-center p-8"><Loader className="animate-spin"/></div> : (
                <Tabs defaultValue="regular">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="regular">Regular Classes</TabsTrigger>
                        <TabsTrigger value="exam">Exams</TabsTrigger>
                    </TabsList>
                    <TabsContent value="regular" className="pt-4">
                        <BlockTable blocks={regularBlocks} />
                    </TabsContent>
                    <TabsContent value="exam" className="pt-4">
                        <BlockTable blocks={examBlocks} />
                    </TabsContent>
                </Tabs>
            )}
        </CardContent>
      </Card>
    </>
  );
}

function BlockTable({ blocks }: { blocks: any[] }) {
    if (blocks.length === 0) {
        return <div className="text-center p-8 text-muted-foreground">No blocks of this type have been assigned to you.</div>;
    }
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Date Range</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>My Assigned Courses</TableHead>
                    <TableHead>Slots</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {blocks.map((block) => (
                    <TableRow key={block.id}>
                        <TableCell>
                            {block.dateRange?.start?.toDate ? format(block.dateRange.start.toDate(), 'PPP') : 'N/A'} - {block.dateRange?.end?.toDate ? format(block.dateRange.end.toDate(), 'PPP') : 'N/A'}
                        </TableCell>
                        <TableCell>
                             <Badge variant={statusVariant[block.status] || 'secondary'} className="capitalize">{block.status}</Badge>
                        </TableCell>
                        <TableCell>
                            <div className="flex flex-wrap gap-1">
                                {block.assignedCourses.map((course: any) => (
                                    <Badge key={course.id} variant="outline">{course.code}</Badge>
                                ))}
                            </div>
                        </TableCell>
                        <TableCell>
                            <p className="text-xs text-muted-foreground">{block.slots.join(', ')}</p>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
}
