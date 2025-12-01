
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
import { Button } from '@/components/ui/button';
import { Loader, PlusSquare } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase, useQuery, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, where, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const timeSlots = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '12:00 - 13:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
  '16:00 - 17:00',
];

const scheduleClassSchema = z.object({
    courseId: z.string().min(1, 'Please select a course.'),
    roomId: z.string().min(1, 'Please select a room.'),
    day: z.string().min(1, 'Day is required.'),
    timeSlot: z.string().min(1, 'Time slot is required.'),
});

type ScheduleClassFormValues = z.infer<typeof scheduleClassSchema>;

function ScheduleClassDialog({ day, timeSlot }: { day: string, timeSlot: string }) {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = React.useState(false);

    // Fetch faculty's courses
    const facultyProfileRef = useMemoFirebase(() => firestore && user ? doc(firestore, 'faculties', user.uid) : null, [firestore, user]);
    const { data: facultyProfile, isLoading: isLoadingFaculty } = useDoc(facultyProfileRef);
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || !facultyProfile?.courses || facultyProfile.courses.length === 0) return null;
        return query(collection(firestore, 'courses'), where('__name__', 'in', facultyProfile.courses));
    }, [firestore, facultyProfile]);
    const { data: myCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    // Fetch all rooms
    const roomsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rooms') : null, [firestore]);
    const { data: rooms, isLoading: isLoadingRooms } = useQuery(roomsQuery);
    
    const form = useForm<ScheduleClassFormValues>({
        resolver: zodResolver(scheduleClassSchema),
        defaultValues: {
            courseId: '',
            roomId: '',
            day: day,
            timeSlot: timeSlot,
        },
    });

    const onSubmit = async (data: ScheduleClassFormValues) => {
        if (!firestore || !user) return;

        const timetableRef = collection(firestore, 'timetables');
        const classData = {
            ...data,
            facultyId: user.uid,
            createdAt: serverTimestamp(),
        };

        try {
            await addDoc(timetableRef, classData);
            toast({ title: 'Class Scheduled', description: 'The class has been added to your timetable.' });
            setOpen(false);
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: timetableRef.path,
                operation: 'create',
                requestResourceData: classData,
            }));
        }
    };

    const isLoading = isLoadingFaculty || isLoadingCourses || isLoadingRooms;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-primary/10">
                    <PlusSquare className="h-6 w-6 text-primary" />
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Schedule a New Class</DialogTitle>
                    <DialogDescription>Schedule a class for {day} at {timeSlot}.</DialogDescription>
                </DialogHeader>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="courseId" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Course</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingCourses}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger></FormControl>
                                    <SelectContent>{myCourses?.map(c => <SelectItem key={c.id} value={c.id}>{c.code} - {c.name}</SelectItem>)}</SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="roomId" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Room</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingRooms}>
                                    <FormControl><SelectTrigger><SelectValue placeholder="Select a room" /></SelectTrigger></FormControl>
                                    <SelectContent>{rooms?.map(r => <SelectItem key={r.id} value={r.id}>{r.location} (Cap: {r.capacity})</SelectItem>)}</SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting || isLoading}>
                                {form.formState.isSubmitting ? 'Scheduling...' : 'Schedule Class'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}


export default function FacultyTimetablePage() {
    const { firestore, user } = useFirebase();

    const timetableQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'timetables'), where('facultyId', '==', user.uid));
    }, [firestore, user]);
    const { data: schedule, isLoading: isLoadingSchedule } = useQuery(timetableQuery);

    const coursesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
    
    const courseMap = React.useMemo(() => {
        if (!courses) return new Map();
        return new Map(courses.map(c => [c.id, c.code]));
    }, [courses]);

    const roomsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rooms') : null, [firestore]);
    const { data: rooms, isLoading: isLoadingRooms } = useQuery(roomsQuery);
    const roomMap = React.useMemo(() => {
        if (!rooms) return new Map();
        return new Map(rooms.map(r => [r.id, r.location]));
    }, [rooms]);

    const scheduleGrid = React.useMemo(() => {
        const grid: { [key: string]: any } = {};
        if (schedule) {
            schedule.forEach(item => {
                grid[`${item.day}-${item.timeSlot}`] = {
                    courseCode: courseMap.get(item.courseId) || 'N/A',
                    roomName: roomMap.get(item.roomId) || 'N/A',
                };
            });
        }
        return grid;
    }, [schedule, courseMap, roomMap]);

    const isLoading = isLoadingSchedule || isLoadingCourses || isLoadingRooms;
    
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Timetable</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>My Weekly Class Schedule</CardTitle>
          <CardDescription>
            View and manage your teaching schedule for the week. Click an empty slot to add a class.
          </CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader className="animate-spin"/></div>
            ) : (
                <div className="overflow-x-auto">
                    <Table className="border">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[120px] border-r">Time</TableHead>
                                {days.map(day => <TableHead key={day}>{day}</TableHead>)}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {timeSlots.map(slot => (
                                <TableRow key={slot}>
                                    <TableCell className="font-medium border-r">{slot}</TableCell>
                                    {days.map(day => {
                                        const cellData = scheduleGrid[`${day}-${slot}`];
                                        return (
                                            <TableCell key={day} className="relative p-0 h-16">
                                                {cellData ? (
                                                    <div className="bg-primary/20 p-2 h-full flex flex-col justify-center">
                                                        <p className="font-bold text-primary">{cellData.courseCode}</p>
                                                        <p className="text-xs text-muted-foreground">{cellData.roomName}</p>
                                                    </div>
                                                ) : (
                                                    <ScheduleClassDialog day={day} timeSlot={slot} />
                                                )}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}

