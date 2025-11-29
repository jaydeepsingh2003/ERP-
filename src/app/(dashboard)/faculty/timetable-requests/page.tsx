'use client';

import * as React from 'react';
import { useForm, useFieldArray, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Loader, PlusCircle, X, CalendarClock } from 'lucide-react';
import { useFirebase, useQuery, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, addDoc, serverTimestamp, query, where, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

const requestSchema = z.object({
  courseRef: z.string().min(1, 'Please select a course.'),
  reason: z.string().min(10, 'Please provide a reason for your request.'),
  preferredSlots: z.array(z.object({ value: z.string().min(1, 'Slot cannot be empty.') })).min(1, 'Please add at least one preferred slot.'),
});

type RequestFormValues = z.infer<typeof requestSchema>;

function RequestForm({ courses, isLoadingCourses }: { courses: any[], isLoadingCourses: boolean }) {
  const { firestore, user } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const form = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      courseRef: '',
      reason: '',
      preferredSlots: [{ value: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "preferredSlots",
  });

  const onSubmit: SubmitHandler<RequestFormValues> = async (data) => {
    if (!firestore || !user) return;

    const requestData = {
      ...data,
      preferredSlots: data.preferredSlots.map(s => s.value),
      by: user.uid,
      status: 'pending',
      createdAt: serverTimestamp(),
    };

    const requestsRef = collection(firestore, 'timetableRequests');
    addDoc(requestsRef, requestData).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: requestsRef.path,
            operation: 'create',
            requestResourceData: requestData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    toast({ title: "Request Submitted", description: "Your timetable request has been sent for review." });
    form.reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={isLoadingCourses}>
          <PlusCircle className="mr-2 h-4 w-4" /> New Timetable Request
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New Timetable Request</DialogTitle>
          <DialogDescription>Request preferred slots for one of your courses.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="courseRef"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Course</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingCourses}>
                    <FormControl><SelectTrigger><SelectValue placeholder={isLoadingCourses ? 'Loading courses...' : 'Select a course'} /></SelectTrigger></FormControl>
                    <SelectContent>
                      {courses.map(course => (
                        <SelectItem key={course.id} value={course.id}>{course.code} - {course.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <FormLabel>Preferred Time Slots</FormLabel>
              <div className="space-y-2 mt-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <FormField
                      control={form.control}
                      name={`preferredSlots.${index}.value`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input placeholder="e.g., Monday 9am-10am" {...field} />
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
                <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => append({ value: "" })}>
                  Add Slot
                </Button>
              </div>
            </div>

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason for Request</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Explain why you prefer these slots..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Submitting...' : 'Submit Request'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  pending: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

export default function FacultyTimetableRequestsPage() {
  const { firestore, user } = useFirebase();

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'timetableRequests'), where('by', '==', user.uid));
  }, [firestore, user]);
  const { data: requests, isLoading: isLoadingRequests } = useQuery(requestsQuery);

  const facultyProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'faculties', user.uid);
  }, [firestore, user]);
  const { data: facultyProfile, isLoading: isLoadingFacultyProfile } = useDoc(facultyProfileRef);

  const coursesQuery = useMemoFirebase(() => {
      if (!firestore || !facultyProfile?.courses || facultyProfile.courses.length === 0) return null;
      return query(collection(firestore, 'courses'), where('__name__', 'in', facultyProfile.courses));
  }, [firestore, facultyProfile]);
  const { data: myCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);


  const courseMap = React.useMemo(() => {
    if (!myCourses) return new Map();
    return new Map(myCourses.map(c => [c.id, c]));
  }, [myCourses]);
  
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">My Timetable Requests</h1>
        <RequestForm courses={myCourses || []} isLoadingCourses={isLoadingCourses || isLoadingFacultyProfile} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Request History</CardTitle>
          <CardDescription>
            A log of all your submitted timetable slot requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Requested Slots</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingRequests ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !requests || requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                    <CalendarClock className="mx-auto h-8 w-8 mb-2"/>
                    You haven't made any timetable requests yet.
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req) => {
                  const course = courseMap.get(req.courseRef);
                  return (
                    <TableRow key={req.id}>
                      <TableCell>
                        {req.createdAt?.toDate ? format(req.createdAt.toDate(), 'PPP') : 'N/A'}
                      </TableCell>
                      <TableCell className="font-medium">{course?.code || 'N/A'}</TableCell>
                      <TableCell>{req.preferredSlots.join(', ')}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[req.status] || 'secondary'} className="capitalize">{req.status}</Badge>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
