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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, updateDoc, serverTimestamp, query } from 'firebase/firestore';
import { Loader, ThumbsUp, ThumbsDown } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
const timeSlots = [
    '09:15-10:15',
    '10:15-11:15',
    '11:15-12:15',
    '12:15-13:15',
    '13:15-14:15',
    '14:15-15:15',
    '15:15-16:15',
];


const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  pending: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

function ViewScheduleDialog({ request, courseMap }: { request: any, courseMap: Map<string, any> }) {
    const timetable = request.proposedTimetable || {};
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">View Proposal</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Proposed Timetable</DialogTitle>
                    <DialogDescription>
                        This is the weekly schedule proposed by the faculty member.
                    </DialogDescription>
                </DialogHeader>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[100px]">Time</TableHead>
                                {daysOfWeek.map(day => <TableHead key={day} className="capitalize">{day}</TableHead>)}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {timeSlots.map(slot => (
                                <TableRow key={slot}>
                                    <TableCell className="font-mono text-xs">{slot}</TableCell>
                                    {daysOfWeek.map(day => {
                                        const key = `${day}-${slot}`;
                                        const courseId = timetable[key];
                                        const courseCode = courseId ? courseMap.get(courseId)?.code : null;
                                        return (
                                            <TableCell key={day} className="text-center">
                                                {courseCode ? <Badge>{courseCode}</Badge> : <span className="text-muted-foreground">-</span>}
                                            </TableCell>
                                        )
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <DialogFooter>
                     <DialogTrigger asChild><Button variant="secondary">Close</Button></DialogTrigger>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

function RequestRow({ request, courseMap, facultyMap }: { request: any, courseMap: Map<string, any>, facultyMap: Map<string, any> }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = React.useState(false);

  const faculty = facultyMap.get(request.by);

  const handleUpdateStatus = async (status: 'approved' | 'rejected') => {
    if (!firestore) return;

    setIsUpdating(true);
    const requestRef = doc(firestore, 'timetableRequests', request.id);

    try {
      await updateDoc(requestRef, {
        status: status,
        updatedAt: serverTimestamp(),
      });
      toast({
        title: 'Request Updated',
        description: `The request has been ${status}.`,
      });
    } catch (error) {
      const permissionError = new FirestorePermissionError({
          path: requestRef.path,
          operation: 'update',
          requestResourceData: { status },
      });
      errorEmitter.emit('permission-error', permissionError);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <TableRow>
      <TableCell>{request.createdAt?.toDate ? format(request.createdAt.toDate(), 'PPP') : 'N/A'}</TableCell>
      <TableCell className="font-medium">{faculty?.displayName || 'Unknown Faculty'}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{request.reason}</TableCell>
      <TableCell>
        <Badge variant={statusVariant[request.status] || 'secondary'} className="capitalize">{request.status}</Badge>
      </TableCell>
      <TableCell className="text-right space-x-2">
         <ViewScheduleDialog request={request} courseMap={courseMap} />
        {request.status === 'pending' && (
          <>
            <Button size="sm" onClick={() => handleUpdateStatus('approved')} disabled={isUpdating}>
              <ThumbsUp className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="destructive" onClick={() => handleUpdateStatus('rejected')} disabled={isUpdating}>
              <ThumbsDown className="h-4 w-4" />
            </Button>
          </>
        )}
      </TableCell>
    </TableRow>
  );
}

export default function TimetableRequestsPage() {
  const { firestore } = useFirebase();

  // Fetch all requests
  const requestsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'timetableRequests'),) : null, [firestore]);
  const { data: requests, isLoading: isLoadingRequests } = useQuery(requestsQuery);

  // Fetch all courses for mapping
  const coursesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]);
  const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
  const courseMap = React.useMemo(() => {
    if (!courses) return new Map();
    return new Map(courses.map(c => [c.id, c]));
  }, [courses]);

  // Fetch all faculty for mapping
  const facultyQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const { data: users, isLoading: isLoadingUsers } = useQuery(facultyQuery);
  const facultyMap = React.useMemo(() => {
    if (!users) return new Map();
    return new Map(users.map(u => [u.uid, u]));
  }, [users]);
  
  const isLoading = isLoadingRequests || isLoadingCourses || isLoadingUsers;

  const pendingRequests = React.useMemo(() => requests?.filter(r => r.status === 'pending') || [], [requests]);
  const otherRequests = React.useMemo(() => requests?.filter(r => r.status !== 'pending') || [], [requests]);

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Manage Timetable Requests</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Pending Faculty Requests</CardTitle>
          <CardDescription>
            Review and approve or reject timetable slot requests from faculty members.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Faculty</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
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
              ) : !pendingRequests || pendingRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                    No pending timetable requests.
                  </TableCell>
                </TableRow>
              ) : (
                pendingRequests.map((req) => (
                  <RequestRow key={req.id} request={req} courseMap={courseMap} facultyMap={facultyMap} />
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Request History</CardTitle>
          <CardDescription>
            A log of all previously approved or rejected requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Faculty</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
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
              ) : !otherRequests || otherRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                    No past requests found.
                  </TableCell>
                </TableRow>
              ) : (
                otherRequests.map((req) => (
                  <RequestRow key={req.id} request={req} courseMap={courseMap} facultyMap={facultyMap} />
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
