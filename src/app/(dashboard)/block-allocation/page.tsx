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
import { Loader, Sparkles, PlusCircle, MoreHorizontal, Edit, Trash, X, ShieldAlert, Send } from 'lucide-react';
import { adjustSchedule, AdjustScheduleOutput } from '@/ai/flows/ai-dynamic-schedule-adjustment';
import { detectScheduleConflicts, DetectScheduleConflictsOutput } from '@/ai/flows/ai-schedule-conflict-detection';
import { generatePersonalizedNotification } from '@/ai/flows/ai-personalized-notifications';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError, useUser } from '@/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, getDocs, where, query as firestoreQuery } from 'firebase/firestore';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { useForm, useFieldArray, SubmitHandler, Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  draft: 'secondary',
  published: 'default',
  archived: 'outline',
};

const assignmentSchema = z.object({
    courseId: z.string().min(1, 'Please select a course'),
    roomId: z.string().min(1, 'Please select a room'),
    facultyId: z.string().min(1, 'Please select a faculty'),
});

const blockSchema = z.object({
  type: z.enum(['regular', 'exam']),
  dateRange: z.object({
      from: z.date(),
      to: z.date().optional(),
  }),
  slots: z.array(z.object({ value: z.string().min(1, 'Slot cannot be empty') })).min(1, "At least one slot is required."),
  status: z.enum(['draft', 'published', 'archived']),
  assignments: z.array(assignmentSchema).optional(),
});

type BlockFormValues = z.infer<typeof blockSchema>;

interface Course {
    id: string;
    code: string;
    name: string;
    program: string;
}
interface Room {
    id: string;
    location: string;
}
interface Faculty {
    uid: string;
    displayName: string;
}

function AssignmentsFields({ control, courses, rooms, faculty }: { control: Control<BlockFormValues>, courses: Course[], rooms: Room[], faculty: Faculty[] }) {
    const { fields, append, remove } = useFieldArray({
        control,
        name: "assignments",
    });

    return (
        <div>
            <FormLabel>Assignments (Course, Room, Faculty)</FormLabel>
            <div className="space-y-2 mt-2">
                {fields.map((field, index) => (
                    <div key={field.id} className="flex items-end gap-2 p-3 border rounded-lg bg-muted/50">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 flex-1">
                             <FormField
                                control={control}
                                name={`assignments.${index}.courseId`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Course</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {courses.map(c => <SelectItem key={c.id} value={c.id}>{c.code} - {c.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={control}
                                name={`assignments.${index}.roomId`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Room</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select room" /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {rooms.map(r => <SelectItem key={r.id} value={r.id}>{r.location}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={control}
                                name={`assignments.${index}.facultyId`}
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs">Faculty</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue placeholder="Select faculty" /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {faculty.map(f => <SelectItem key={f.uid} value={f.uid}>{f.displayName}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => append({ courseId: '', roomId: '', facultyId: '' })}
                >
                    Add Assignment
                </Button>
            </div>
        </div>
    );
}

function BlockFormFields({ control, courses, rooms, faculty }: { control: any, courses: Course[], rooms: Room[], faculty: Faculty[] }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "slots",
  });
  
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <FormField
            control={control}
            name="type"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Block Type</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                    <SelectContent>
                        <SelectItem value="regular">Regular Classes</SelectItem>
                        <SelectItem value="exam">Exams</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
            </FormItem>
            )}
        />
        <FormField
            control={control}
            name="status"
            render={({ field }) => (
            <FormItem>
                <FormLabel>Status</FormLabel>
                 <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger></FormControl>
                    <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                </Select>
                <FormMessage />
            </FormItem>
            )}
        />
      </div>
      <FormField
        control={control}
        name="dateRange"
        render={({ field }) => (
          <FormItem className="flex flex-col">
            <FormLabel>Date range</FormLabel>
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full pl-3 text-left font-normal",
                      !field.value?.from && "text-muted-foreground"
                    )}
                  >
                    {field.value?.from ? (
                      field.value.to ? (
                        <>
                          {format(field.value.from, "LLL dd, y")} -{" "}
                          {format(field.value.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(field.value.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Pick a date range</span>
                    )}
                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={{from: field.value?.from, to: field.value?.to}}
                  onSelect={(range) => field.onChange({from: range?.from, to: range?.to})}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        )}
      />
      <div>
        <FormLabel>Time Slots</FormLabel>
        <div className="space-y-2 mt-2">
           {fields.map((field, index) => (
             <div key={field.id} className="flex items-center gap-2">
                <FormField
                  control={control}
                  name={`slots.${index}.value`}
                  render={({ field }) => (
                     <FormItem className="flex-1">
                        <FormControl>
                          <Input placeholder="e.g., 09:00-10:00" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                  <X className="h-4 w-4" />
                </Button>
             </div>
           ))}
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => append({ value: "" })}
            >
                Add Slot
            </Button>
        </div>
      </div>
       <AssignmentsFields control={control} courses={courses} rooms={rooms} faculty={faculty} />
    </>
  )
}

function AddBlockDialog({ courses, rooms, faculty }: { courses: Course[], rooms: Room[], faculty: Faculty[] }) {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = React.useState(false);
    
    const form = useForm<BlockFormValues>({
        resolver: zodResolver(blockSchema),
        defaultValues: {
            type: "regular",
            dateRange: {
                from: new Date(),
                to: undefined,
            },
            slots: [{value: '09:00-10:00'}],
            status: "draft",
            assignments: [],
        },
    });

    const onSubmit: SubmitHandler<BlockFormValues> = async (data) => {
        if (!firestore || !user) return;

        const roomAssignments: Record<string, string> = {};
        const facultyAssignments: Record<string, string> = {};

        data.assignments?.forEach(({ courseId, roomId, facultyId }) => {
            if (courseId && roomId) roomAssignments[courseId] = roomId;
            if (courseId && facultyId) facultyAssignments[courseId] = facultyId;
        });

        const blockData = {
            type: data.type,
            status: data.status,
            dateRange: {
                start: data.dateRange.from,
                end: data.dateRange.to || data.dateRange.from,
            },
            slots: data.slots.map(s => s.value),
            roomAssignments,
            facultyAssignments,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };

        const blocksRef = collection(firestore, 'blocks');
        addDoc(blocksRef, blockData).catch((error) => {
            const permissionError = new FirestorePermissionError({
                path: blocksRef.path,
                operation: 'create',
                requestResourceData: blockData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });

        toast({ title: "Block Created", description: "The new scheduling block has been added."});
        form.reset();
        setOpen(false);
    }
    
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button><PlusCircle className="mr-2 h-4 w-4" /> Add New Block</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Add New Scheduling Block</DialogTitle>
                    <DialogDescription>Fill in the details for the new block.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <BlockFormFields control={form.control} courses={courses} rooms={rooms} faculty={faculty} />
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? 'Adding...' : 'Add Block'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

function EditBlockDialog({ block, courses, rooms, faculty }: { block: any, courses: Course[], rooms: Room[], faculty: Faculty[] }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = React.useState(false);

     const initialAssignments = Object.entries(block.roomAssignments || {}).map(([courseId, roomId]) => ({
        courseId,
        roomId: roomId as string,
        facultyId: block.facultyAssignments?.[courseId] || '',
    }));

    const form = useForm<BlockFormValues>({
        resolver: zodResolver(blockSchema),
        defaultValues: {
            ...block,
            dateRange: {
                from: block.dateRange.start.toDate(),
                to: block.dateRange.end ? block.dateRange.end.toDate() : block.dateRange.start.toDate(),
            },
            slots: block.slots.map((s: string) => ({ value: s })),
            assignments: initialAssignments,
        },
    });

    const onSubmit: SubmitHandler<BlockFormValues> = async (data) => {
        if (!firestore) return;

        const roomAssignments: Record<string, string> = {};
        const facultyAssignments: Record<string, string> = {};

        data.assignments?.forEach(({ courseId, roomId, facultyId }) => {
            if (courseId && roomId) roomAssignments[courseId] = roomId;
            if (courseId && facultyId) facultyAssignments[courseId] = facultyId;
        });

        const blockRef = doc(firestore, 'blocks', block.id);
        const updatedData = {
            type: data.type,
            status: data.status,
            dateRange: {
                start: data.dateRange.from,
                end: data.dateRange.to || data.dateRange.from,
            },
            slots: data.slots.map(s => s.value),
            roomAssignments,
            facultyAssignments,
            updatedAt: serverTimestamp(),
        };

        updateDoc(blockRef, updatedData).catch((error) => {
            const permissionError = new FirestorePermissionError({
                path: blockRef.path,
                operation: 'update',
                requestResourceData: updatedData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });

        toast({ title: "Block Updated", description: "The scheduling block has been updated." });
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <DialogTrigger asChild>
                    <button className="w-full text-left flex items-center">
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                    </button>
                </DialogTrigger>
            </DropdownMenuItem>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Edit Block</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <BlockFormFields control={form.control} courses={courses} rooms={rooms} faculty={faculty} />
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function DeleteBlockDialog({ block }: { block: any }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();

    const handleDelete = async () => {
        if (!firestore) return;
        const blockRef = doc(firestore, 'blocks', block.id);
        
        deleteDoc(blockRef).catch((error) => {
            const permissionError = new FirestorePermissionError({
                path: blockRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        });

        toast({
            variant: "destructive",
            title: "Block Deleted",
            description: `The block has been permanently deleted.`
        });
    }

    return (
         <AlertDialog>
            <AlertDialogTrigger asChild>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                    <Trash className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>This action cannot be undone. This will permanently delete the scheduling block.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Yes, delete block</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

function PublishBlockDialog({ block, courses }: { block: any, courses: Course[] }) {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    const [isPublishing, setIsPublishing] = React.useState(false);

    const handlePublish = async () => {
        if (!firestore || !user) return;
        setIsPublishing(true);
        const blockRef = doc(firestore, 'blocks', block.id);

        const updateData = {
            status: 'published',
            publishedAt: serverTimestamp(),
            publishedBy: user.uid,
        };

        try {
            await updateDoc(blockRef, updateData);

            // Find courses in this block
            const assignedCourseIds = Object.keys(block.roomAssignments || {});
            const assignedCourses = courses.filter(c => assignedCourseIds.includes(c.id));

            // Find all students in the programs of the assigned courses
            const programNames = [...new Set(assignedCourses.map(c => c.program))];
            if (programNames.length > 0) {
                 const studentsQuery = firestoreQuery(collection(firestore, 'students'), where('program', 'in', programNames));
                 const studentsSnapshot = await getDocs(studentsQuery);
                 const studentUserIds = studentsSnapshot.docs.map(d => d.data().userId);
                
                // Send notification to each student
                for (const studentId of studentUserIds) {
                    const notifPayload = {
                        userId: studentId,
                        notificationType: 'Alert',
                        userData: { preferences: 'push' }, // Example user data
                        eventData: {
                            blockType: block.type,
                            startDate: format(block.dateRange.start.toDate(), 'PPP'),
                        },
                    };

                    const notification = await generatePersonalizedNotification(notifPayload);
                    
                    const notificationsRef = collection(firestore, 'notifications');
                    const notificationData = {
                        to: studentId,
                        type: 'Alert',
                        message: `The ${block.type} schedule starting ${notifPayload.eventData.startDate} is now published.`,
                        read: false,
                        createdAt: serverTimestamp(),
                    };
                    addDoc(notificationsRef, notificationData).catch((e) => {
                         console.error("Failed to send notification for student:", studentId, e);
                         const permissionError = new FirestorePermissionError({
                            path: notificationsRef.path,
                            operation: 'create',
                            requestResourceData: notificationData,
                        });
                        errorEmitter.emit('permission-error', permissionError);
                    });
                }
            }


            toast({ title: 'Block Published', description: 'The schedule is now live and notifications have been sent.' });

        } catch (e) {
            console.error("Publishing error: ", e);
            const permissionError = new FirestorePermissionError({
                path: blockRef.path,
                operation: 'update',
                requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', permissionError);
        } finally {
            setIsPublishing(false);
        }
    }

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                 <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                    <Send className="mr-2 h-4 w-4" /> Publish
                </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
                 <AlertDialogHeader>
                    <AlertDialogTitle>Publish Schedule?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will make the block visible to students and faculty, and send out notifications. This action cannot be easily undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handlePublish} disabled={isPublishing}>
                        {isPublishing ? 'Publishing...' : 'Yes, Publish'}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

function BlockRow({ block, courses, rooms, faculty }: { block: any, courses: Course[], rooms: Room[], faculty: Faculty[] }) {
    return (
        <TableRow>
            <TableCell>
                {block.dateRange?.start?.toDate ? format(block.dateRange.start.toDate(), 'PPP') : 'N/A'} - {block.dateRange?.end?.toDate ? format(block.dateRange.end.toDate(), 'PPP') : 'N/A'}
            </TableCell>
            <TableCell>
                <Badge variant={statusVariant[block.status] || 'secondary'} className="capitalize">{block.status}</Badge>
            </TableCell>
            <TableCell>
                {block.slots ? block.slots.length : 0}
            </TableCell>
            <TableCell>
                {block.roomAssignments ? Object.keys(block.roomAssignments).length : 0}
            </TableCell>
            <TableCell className="text-right">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <EditBlockDialog block={block} courses={courses} rooms={rooms} faculty={faculty} />
                        {block.status === 'draft' && <PublishBlockDialog block={block} courses={courses} />}
                        <DropdownMenuSeparator />
                        <DeleteBlockDialog block={block} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </TableCell>
        </TableRow>
    );
}

function BlocksTable({ blocks, isLoading, courses, rooms, faculty }: { blocks: any[] | null, isLoading: boolean, courses: Course[], rooms: Room[], faculty: Faculty[] }) {
    return (
        <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date Range</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Slots Defined</TableHead>
                <TableHead>Courses Assigned</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !blocks || blocks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    No scheduling blocks of this type have been created.
                  </TableCell>
                </TableRow>
              ) : (
                blocks.map((block) => (
                  <BlockRow key={block.id} block={block} courses={courses} rooms={rooms} faculty={faculty} />
                ))
              )}
            </TableBody>
          </Table>
    );
}


export default function BlockAllocationPage() {
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [aiResult, setAiResult] = React.useState<AdjustScheduleOutput | null>(null);
    const [conflictResult, setConflictResult] = React.useState<DetectScheduleConflictsOutput | null>(null);
    const [isCheckingConflicts, setIsCheckingConflicts] = React.useState(false);

    const { firestore } = useFirebase();

    const blocksQuery = useMemoFirebase(() => firestore ? collection(firestore, 'blocks') : null, [firestore]);
    const { data: blocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);
    
    const coursesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery<Course>(coursesQuery);

    const roomsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rooms') : null, [firestore]);
    const { data: rooms, isLoading: isLoadingRooms } = useQuery<Room>(roomsQuery);

    const facultyQuery = useMemoFirebase(() => firestore ? firestoreQuery(collection(firestore, 'users'), where('role', '==', 'faculty')) : null, [firestore]);
    const { data: faculty, isLoading: isLoadingFaculty } = useQuery<Faculty>(facultyQuery);
    
    const { regularBlocks, examBlocks } = React.useMemo(() => {
        const regular = blocks?.filter(b => b.type === 'regular') || [];
        const exam = blocks?.filter(b => b.type === 'exam') || [];
        return { regularBlocks: regular, examBlocks: exam };
    }, [blocks]);

    const handleAdjustSchedule = async () => {
        setIsLoading(true);
        setError(null);
        setAiResult(null);
        setConflictResult(null);

        const input = {
            currentSchedule: JSON.stringify(blocks, null, 2),
            resourceAvailability: JSON.stringify(rooms, null, 2),
            studentFeedback: JSON.stringify({ "CS101": "Feedback suggests class is too early." }) // Placeholder
        };

        try {
            const result = await adjustSchedule(input);
            setAiResult(result);
        } catch(e) {
            console.error(e);
            setError("Failed to get schedule adjustment from AI. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };
    
     const handleConflictCheck = async () => {
        setIsCheckingConflicts(true);
        setError(null);
        setAiResult(null);
        setConflictResult(null);

        try {
            const result = await detectScheduleConflicts({
                blocks: JSON.stringify(blocks?.filter(b => b.status === 'published') || [], null, 2),
                rooms: JSON.stringify(rooms || [], null, 2),
                courses: JSON.stringify(courses || [], null, 2)
            });
            setConflictResult(result);
        } catch (e) {
            console.error(e);
            setError("Failed to run conflict detection. Please try again.");
        } finally {
            setIsCheckingConflicts(false);
        }
    };

    const allDataIsLoading = isLoadingBlocks || isLoadingCourses || isLoadingRooms || isLoadingFaculty;
    const coursesData = courses || [];
    const roomsData = rooms || [];
    const facultyData = faculty || [];

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Block Allocation</h1>
        <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsDialogOpen(true)} disabled={allDataIsLoading}><Sparkles className="mr-2 h-4 w-4" /> AI Tools</Button>
            <AddBlockDialog courses={coursesData} rooms={roomsData} faculty={facultyData} />
        </div>
      </div>
        <Card>
            <CardHeader>
                <CardTitle>Scheduling Blocks</CardTitle>
                <CardDescription>Overview of all regular class and exam scheduling blocks.</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="regular">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="regular">Regular Classes</TabsTrigger>
                        <TabsTrigger value="exam">Exams</TabsTrigger>
                    </TabsList>
                    <TabsContent value="regular" className="pt-4">
                        <BlocksTable blocks={regularBlocks} isLoading={isLoadingBlocks} courses={coursesData} rooms={roomsData} faculty={facultyData} />
                    </TabsContent>
                    <TabsContent value="exam" className="pt-4">
                        <BlocksTable blocks={examBlocks} isLoading={isLoadingBlocks} courses={coursesData} rooms={roomsData} faculty={facultyData} />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-4xl">
            <DialogHeader>
                <DialogTitle>AI Scheduling Tools</DialogTitle>
                <DialogDescription>
                    Use AI to dynamically adjust schedules or detect conflicts in the current plan.
                </DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="adjust" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="adjust">Dynamic Adjustment</TabsTrigger>
                    <TabsTrigger value="conflict">Conflict Detection</TabsTrigger>
                </TabsList>
                <TabsContent value="adjust">
                     <div className="grid md:grid-cols-2 gap-4 py-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Current Data</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 text-xs">
                                <div>
                                    <h4 className="font-semibold mb-1">Current Blocks</h4>
                                    <Textarea readOnly value={JSON.stringify(blocks || [], null, 2)} className="h-32 font-mono" />
                                </div>
                                <div>
                                    <h4 className="font-semibold mb-1">Room Data</h4>
                                    <Textarea readOnly value={JSON.stringify(rooms || [], null, 2)} className="h-20 font-mono" />
                                </div>
                                <div>
                                    <h4 className="font-semibold mb-1">Student Feedback (Placeholder)</h4>
                                    <Textarea readOnly defaultValue={'{\n  "CS101": "Feedback suggests class is too early."\n}'} className="h-20 font-mono" />
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="text-primary"/> AI Suggestions</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Button onClick={handleAdjustSchedule} disabled={isLoading || allDataIsLoading} className="mb-4 w-full">
                                    {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : "Generate Adjusted Schedule"}
                                </Button>
                                {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                                {aiResult && (
                                    <div className="space-y-4 text-xs">
                                        <div>
                                            <h4 className="font-semibold mb-1">Adjusted Schedule</h4>
                                            <Textarea readOnly value={aiResult.adjustedSchedule} className="h-32 font-mono"/>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-1">Reasoning</h4>
                                            <p className="text-muted-foreground bg-muted p-2 rounded-md">{aiResult.reasoning}</p>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>
                 <TabsContent value="conflict">
                   <div className="pt-4">
                     <Button onClick={handleConflictCheck} disabled={isCheckingConflicts || allDataIsLoading} className="w-full">
                        {isCheckingConflicts ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Checking...</> : <><ShieldAlert className="mr-2 h-4 w-4"/> Check for Conflicts</>}
                     </Button>
                     {error && <Alert variant="destructive" className="mt-4"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                     {conflictResult && (
                        <Card className="mt-4">
                            <CardHeader>
                                <CardTitle className={cn("text-base", conflictResult.hasConflicts && "text-destructive")}>{conflictResult.summary}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {conflictResult.conflicts.length > 0 ? (
                                    <ul className="space-y-3">
                                        {conflictResult.conflicts.map((conflict, index) => (
                                            <li key={index} className="border-l-4 border-destructive pl-3">
                                                <p className="font-semibold">{conflict.type}</p>
                                                <p className="text-sm text-muted-foreground">{conflict.details}</p>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-green-600">No scheduling conflicts were found in the published blocks.</p>
                                )}
                            </CardContent>
                        </Card>
                     )}
                   </div>
                </TabsContent>
            </Tabs>
            <DialogFooter>
                <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Close</Button>
                {aiResult && <Button disabled={!aiResult}>Apply Adjustments</Button>}
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
