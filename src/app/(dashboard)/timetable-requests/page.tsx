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
import { collection, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Loader, ThumbsUp, ThumbsDown } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  pending: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

function RequestRow({ request, courseMap, facultyMap }: { request: any, courseMap: Map<string, any>, facultyMap: Map<string, any> }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = React.useState(false);

  const course = courseMap.get(request.courseRef);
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
      <TableCell>{course?.code || 'N/A'}</TableCell>
      <TableCell>{request.preferredSlots.join(', ')}</TableCell>
      <TableCell>
        <Badge variant={statusVariant[request.status] || 'secondary'} className="capitalize">{request.status}</Badge>
      </TableCell>
      <TableCell className="text-right">
        {request.status === 'pending' && (
          <div className="flex gap-2 justify-end">
            <Button size="sm" onClick={() => handleUpdateStatus('approved')} disabled={isUpdating}>
              <ThumbsUp className="mr-2 h-4 w-4" /> Approve
            </Button>
            <Button size="sm" variant="destructive" onClick={() => handleUpdateStatus('rejected')} disabled={isUpdating}>
              <ThumbsDown className="mr-2 h-4 w-4" /> Reject
            </Button>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

export default function TimetableRequestsPage() {
  const { firestore } = useFirebase();

  // Fetch all requests
  const requestsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'timetableRequests') : null, [firestore]);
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

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Manage Timetable Requests</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Faculty Timetable Requests</CardTitle>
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
                <TableHead>Course</TableHead>
                <TableHead>Preferred Slots</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !requests || requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground h-24">
                    No pending timetable requests.
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((req) => (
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

    