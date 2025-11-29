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
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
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
import { Input } from '@/components/ui/input';
import { Loader, PlusCircle, MoreHorizontal, Edit, Trash, X } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useForm, SubmitHandler, useFieldArray, Control } from 'react-hook-form';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

const cloSchema = z.object({
  code: z.string().min(1, 'CLO code is required'),
  description: z.string().min(1, 'CLO description is required'),
  mappedPOs: z.array(z.string()).optional(),
});

const courseSchema = z.object({
  name: z.string().min(1, 'Course name is required'),
  code: z.string().min(1, 'Course code is required'),
  credits: z.coerce.number().min(1, 'Credits must be at least 1'),
  semester: z.coerce.number().min(1, 'Semester must be at least 1'),
  program: z.string().min(1, 'Program is required'),
  clo: z.array(cloSchema).optional(),
});

type CourseFormValues = z.infer<typeof courseSchema>;

interface Program {
  id: string;
  name: string;
}

function CourseFormFields({ control, programs, isLoadingPrograms }: { control: Control<CourseFormValues>, programs: Program[], isLoadingPrograms: boolean }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "clo",
  });

  return (
    <>
      <FormField
        control={control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Name</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Introduction to Programming" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
       <FormField
        control={control}
        name="code"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Code</FormLabel>
            <FormControl>
              <Input placeholder="e.g., CS101" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="program"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Program</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingPrograms}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder={isLoadingPrograms ? "Loading..." : "Select a program"} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {isLoadingPrograms ? <div className="p-4 text-center text-sm">Loading...</div> :
                  programs.map((program) => (
                    <SelectItem key={program.id} value={program.name}>{program.name}</SelectItem>
                  ))
                }
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={control}
          name="credits"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Credits</FormLabel>
              <FormControl>
                <Input type="number" min="1" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="semester"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Semester</FormLabel>
              <FormControl>
                <Input type="number" min="1" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

       <div>
        <FormLabel>Course Learning Outcomes (CLOs)</FormLabel>
        <div className="space-y-2 mt-2">
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-start gap-2 p-3 border rounded-lg bg-muted/50">
              <div className="grid gap-2 flex-1">
                <FormField
                  control={control}
                  name={`clo.${index}.code`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">CLO Code</FormLabel>
                      <FormControl>
                        <Input placeholder={`CLO-${index + 1}`} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name={`clo.${index}.description`}
                  render={({ field }) => (
                    <FormItem>
                       <FormLabel className="text-xs">Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe the learning outcome..." {...field} className="h-16" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <Button type="button" variant="ghost" size="icon" className="mt-6" onClick={() => remove(index)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => append({ code: `CLO-${fields.length + 1}`, description: '' })}
          >
            Add CLO
          </Button>
        </div>
      </div>
    </>
  );
}


function AddCourseDialog({ programs, isLoadingPrograms }: { programs: Program[], isLoadingPrograms: boolean }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: '',
      code: '',
      credits: 1,
      semester: 1,
      program: '',
      clo: [],
    },
  });

  const onSubmit: SubmitHandler<CourseFormValues> = async (data) => {
    if (!firestore) return;

    const courseData = { ...data, createdAt: serverTimestamp() };
    
    const coursesRef = collection(firestore, 'courses');
    addDoc(coursesRef, courseData).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: coursesRef.path,
            operation: 'create',
            requestResourceData: courseData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });
    toast({ title: 'Course Added', description: `${data.name} has been created.` });
    form.reset();
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Course
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Course</DialogTitle>
          <DialogDescription>Fill in the details for the new course, including its learning outcomes.</DialogDescription>
        </DialogHeader>
         <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <CourseFormFields control={form.control} programs={programs} isLoadingPrograms={isLoadingPrograms} />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Adding...' : 'Add Course'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}


function EditCourseDialog({ course, programs, isLoadingPrograms }: { course: any, programs: Program[], isLoadingPrograms: boolean }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
        ...course,
        clo: course.clo || [], // Ensure clo is an array
    },
  });

  const onSubmit: SubmitHandler<CourseFormValues> = async (data) => {
    if (!firestore) return;

    const courseRef = doc(firestore, 'courses', course.id);
    const updatedData = { ...data, updatedAt: serverTimestamp() };

    updateDoc(courseRef, updatedData).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: courseRef.path,
            operation: 'update',
            requestResourceData: updatedData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    toast({ title: 'Course Updated', description: `${data.name} has been updated.` });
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
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Course</DialogTitle>
          <DialogDescription>Update the details for {course.name}.</DialogDescription>
        </DialogHeader>
         <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <CourseFormFields control={form.control} programs={programs} isLoadingPrograms={isLoadingPrograms} />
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

function DeleteCourseDialog({ course }: { course: any }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const handleDelete = () => {
    if (!firestore) return;
    const courseRef = doc(firestore, 'courses', course.id);
    
    deleteDoc(courseRef).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: courseRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    toast({
        variant: "destructive",
        title: "Course Deleted",
        description: `${course.name} has been permanently deleted.`
    });
    setOpen(false);
  };
  
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <DropdownMenuItem
          onSelect={(e) => e.preventDefault()}
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <Trash className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the course
            "{course.name}".
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive hover:bg-destructive/90"
          >
            Yes, delete course
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}


function CourseRow({ course, programs, isLoadingPrograms }: { course: any, programs: Program[], isLoadingPrograms: boolean }) {
    return (
        <TableRow>
            <TableCell className="font-medium">{course.code}</TableCell>
            <TableCell>{course.name}</TableCell>
            <TableCell>{course.program}</TableCell>
            <TableCell>{course.credits}</TableCell>
            <TableCell>{course.semester}</TableCell>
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
                        <DropdownMenuSeparator />
                        <EditCourseDialog course={course} programs={programs} isLoadingPrograms={isLoadingPrograms} />
                        <DeleteCourseDialog course={course} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </TableCell>
        </TableRow>
    );
}

export default function CoursesPage() {
  const { firestore } = useFirebase();

  const coursesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'courses');
  }, [firestore]);
  const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

  const programsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'programs');
  }, [firestore]);
  const { data: programsData, isLoading: isLoadingPrograms } = useQuery<Program>(programsQuery);

  const programs = programsData || [];


  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Course Management</h1>
        <AddCourseDialog programs={programs} isLoadingPrograms={isLoadingPrograms} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All Courses</CardTitle>
          <CardDescription>
            A list of all courses offered by the university.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course Code</TableHead>
                <TableHead>Course Name</TableHead>
                <TableHead>Program</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingCourses ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !courses || courses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    No courses found. Add a new course to get started.
                  </TableCell>
                </TableRow>
              ) : (
                courses.map((course) => (
                  <CourseRow key={course.id} course={course} programs={programs} isLoadingPrograms={isLoadingPrograms}/>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
