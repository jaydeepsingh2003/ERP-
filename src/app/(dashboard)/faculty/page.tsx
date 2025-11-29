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
import { Loader, MoreHorizontal, UserPlus, Edit, Trash2 } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useForm, SubmitHandler, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { MultiSelect } from '@/components/ui/multi-select';

const facultyProfileSchema = z.object({
  displayName: z.string().min(1, 'Display name is required'),
  department: z.string().optional(),
  office: z.string().optional(),
  contact: z.string().optional(),
  courses: z.array(z.string()).optional(),
});

type FacultyProfileFormValues = z.infer<typeof facultyProfileSchema>;

function EditFacultyDialog({ faculty, courses: allCourses }: { faculty: any, courses: any[] }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const courseOptions = allCourses.map(c => ({ value: c.id, label: `${c.code} - ${c.name}` }));

  const form = useForm<FacultyProfileFormValues>({
    resolver: zodResolver(facultyProfileSchema),
    defaultValues: {
      displayName: faculty.displayName || '',
      department: faculty.department || '',
      office: faculty.office || '',
      contact: faculty.contact || '',
      courses: faculty.courses || [],
    },
  });

  const onSubmit: SubmitHandler<FacultyProfileFormValues> = async (data) => {
    if (!firestore) return;

    const userRef = doc(firestore, 'users', faculty.uid);
    const facultyProfileRef = doc(firestore, 'faculties', faculty.uid);
    
    const userUpdateData = {
        displayName: data.displayName,
        updatedAt: serverTimestamp(),
    };
    
    const profileUpdateData = {
        department: data.department,
        office: data.office,
        contact: data.contact,
        courses: data.courses,
        updatedAt: serverTimestamp(),
    };

    try {
        // Using Promise.all to run updates concurrently
        await Promise.all([
            updateDoc(userRef, userUpdateData),
            updateDoc(facultyProfileRef, profileUpdateData)
        ]);

        toast({ title: 'Faculty Updated', description: `${data.displayName}'s profile has been updated.` });
        setOpen(false);
    } catch (error) {
        console.error("Error updating faculty:", error);
        // Emitting a generic error, specific errors could be handled for each update
         errorEmitter.emit(
            'permission-error',
            new FirestorePermissionError({
                path: facultyProfileRef.path,
                operation: 'update',
                requestResourceData: profileUpdateData,
            })
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
        <DialogTrigger asChild>
          <button className="w-full text-left flex items-center"><Edit className="mr-2 h-4 w-4" /> Edit Profile</button>
        </DialogTrigger>
      </DropdownMenuItem>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Faculty Profile</DialogTitle>
          <DialogDescription>Update details for {faculty.displayName}.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g., Computer Science" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="office"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Office Location</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g., Building C, Office 203" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="contact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Number</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g., +1 234 567 890" /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="courses"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assigned Courses</FormLabel>
                  <MultiSelect
                    options={courseOptions}
                    selected={field.value || []}
                    onChange={field.onChange}
                    className="w-full"
                    placeholder="Select courses..."
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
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

export default function FacultyManagementPage() {
  const { firestore } = useFirebase();

  const facultyUsersQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users'); 
  }, [firestore]);
  const { data: users, isLoading: isLoadingUsers } = useQuery(facultyUsersQuery);

  const facultyProfilesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'faculties');
  }, [firestore]);
  const { data: facultyProfiles, isLoading: isLoadingProfiles } = useQuery(facultyProfilesQuery);
  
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
      const assignedCourseCodes = profile?.courses?.map((courseId: string) => coursesMap.get(courseId) || courseId) || [];
      
      return {
        ...user,
        ...profile,
        assignedCourses: assignedCourseCodes,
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
                                <EditFacultyDialog faculty={faculty} courses={courses || []} />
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
