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
import { Loader, MoreHorizontal, UserPlus } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

export default function FacultyManagementPage() {
  const { firestore } = useFirebase();

  // 1. Fetch all users with the 'faculty' role
  const facultyUsersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users'); 
    // In a real app with many users, you'd filter by role on the backend if possible,
    // but Firestore doesn't support querying by a field that isn't in a composite index
    // if other filters are applied. We filter client-side for simplicity here.
  }, [firestore]);
  const { data: users, isLoading: isLoadingUsers } = useQuery(facultyUsersQuery);

  // 2. Fetch all faculty profiles
  const facultyProfilesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'faculties');
  }, [firestore]);
  const { data: facultyProfiles, isLoading: isLoadingProfiles } = useQuery(facultyProfilesQuery);
  
  // 3. Fetch all courses for mapping
  const coursesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'courses');
  }, [firestore]);
  const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);


  const facultyData = React.useMemo(() => {
    if (!users || !facultyProfiles || !courses) return [];

    const facultyUsers = users.filter(u => u.role === 'faculty');
    const profilesMap = new Map(facultyProfiles.map(p => [p.userId, p]));
    const coursesMap = new Map(courses.map(c => [c.id, c.code]));

    return facultyUsers.map(user => {
      const profile = profilesMap.get(user.uid);
      const assignedCourses = profile?.courses?.map((courseId: string) => coursesMap.get(courseId) || courseId) || [];
      
      return {
        ...user,
        ...profile,
        assignedCourses,
      };
    });
  }, [users, facultyProfiles, courses]);

  const isLoading = isLoadingUsers || isLoadingProfiles || isLoadingCourses;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Faculty Management</h1>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" /> Add New Faculty
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All Faculty Members</CardTitle>
          <CardDescription>A list of all faculty members in the system.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Assigned Courses</TableHead>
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
              ) : facultyData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground h-24">
                    No faculty members found.
                  </TableCell>
                </TableRow>
              ) : (
                facultyData.map((faculty) => (
                  <TableRow key={faculty.uid}>
                    <TableCell className="font-medium">{faculty.displayName}</TableCell>
                    <TableCell>{faculty.email}</TableCell>
                    <TableCell>{faculty.department || 'N/A'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {faculty.assignedCourses.length > 0 ? faculty.assignedCourses.map((code: string) => (
                          <Badge key={code} variant="secondary">{code}</Badge>
                        )) : <span className="text-xs text-muted-foreground">None</span>}
                      </div>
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
                                <DropdownMenuItem>Edit Profile</DropdownMenuItem>
                                <DropdownMenuItem>Manage Courses</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
