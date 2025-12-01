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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Loader, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const admissionStatusOptions = ["applied", "in_review", "admitted", "rejected", "enrolled"];

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  applied: 'secondary',
  in_review: 'outline',
  admitted: 'default',
  rejected: 'destructive',
  enrolled: 'default',
};

export default function StudentEnrollmentsPage() {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [students, setStudents] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);

    const [searchQuery, setSearchQuery] = React.useState('');
    const [statusFilter, setStatusFilter] = React.useState('all');

    // 1. Fetch all courses for the dropdown
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'courses');
    }, [firestore]);
    const { data: allCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);


    React.useEffect(() => {
        const fetchStudents = async () => {
            if (!firestore || !selectedCourseId) {
                setStudents([]);
                return;
            };

            const selectedCourse = allCourses?.find(c => c.id === selectedCourseId);
            if (!selectedCourse || !selectedCourse.program) {
                toast({ variant: 'destructive', title: 'Error', description: 'Selected course does not have a program assigned.' });
                setStudents([]);
                return;
            }

            setIsLoadingStudents(true);
            setStudents([]);
            
            try {
                // Query student profiles who are enrolled in the same program as the course
                const studentProfilesQuery = query(collection(firestore, 'students'), where('program', '==', selectedCourse.program));
                const profileSnapshot = await getDocs(studentProfilesQuery);
                
                const studentProfiles = profileSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                const studentUserIds = studentProfiles.map(p => p.userId);
                
                if (studentUserIds.length === 0) {
                     setStudents([]);
                     setIsLoadingStudents(false);
                     return;
                }

                // Query the users collection to get details like name and email
                const usersQuery = query(collection(firestore, 'users'), where('uid', 'in', studentUserIds));
                const usersSnapshot = await getDocs(usersQuery);

                const usersMap = new Map(usersSnapshot.docs.map(doc => [doc.data().uid, doc.data()]));

                const studentList = studentProfiles.map(profile => {
                    const user_ = usersMap.get(profile.userId);
                    return {
                        ...profile,
                        ...user_,
                        id: profile.id, // Ensure student profile ID is primary
                        uid: profile.userId
                    };
                });


                setStudents(studentList);
            } catch (error) {
                console.error("Error fetching students for course:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load student roster for this course.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudents();
    }, [selectedCourseId, firestore, toast, allCourses]);

    const filteredStudents = React.useMemo(() => {
        return students.filter(student => {
            const searchMatch = student.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) || student.email?.toLowerCase().includes(searchQuery.toLowerCase());
            const statusMatch = statusFilter === 'all' || student.admissionStatus === statusFilter;
            return searchMatch && statusMatch;
        });
    }, [students, searchQuery, statusFilter]);

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Student Enrollments</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Course Roster</CardTitle>
            <CardDescription>Select a course to view and manage student enrollments based on their program.</CardDescription>
            <div className="pt-4 flex flex-col md:flex-row gap-4">
                <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoadingCourses}>
                    <SelectTrigger className="w-full md:w-[320px]">
                        <SelectValue placeholder={isLoadingCourses ? "Loading courses..." : "Select a Course"} />
                    </SelectTrigger>
                    <SelectContent>
                        {isLoadingCourses ? (
                            <div className="flex items-center justify-center p-2"><Loader className="animate-spin h-4 w-4" /></div>
                        ) : allCourses?.length === 0 ? (
                            <SelectItem value="none" disabled>No courses available</SelectItem>
                        ) : (
                            allCourses?.map(course => (
                                <SelectItem key={course.id} value={course.id}>{course.code} - {course.name}</SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
                 <div className="relative w-full md:w-auto md:flex-grow">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Search by name or email..."
                        className="pl-8 sm:w-full md:w-[300px] lg:w-[400px]"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        disabled={!selectedCourseId}
                    />
                </div>
                 <Select onValueChange={setStatusFilter} value={statusFilter} disabled={!selectedCourseId}>
                    <SelectTrigger className="w-full md:w-[180px]">
                        <SelectValue placeholder="Filter by Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        {admissionStatusOptions.map(status => (
                            <SelectItem key={status} value={status} className="capitalize">{status.replace('_', ' ')}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Admission Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {isLoadingStudents ? (
                    <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                            <Loader className="mx-auto animate-spin" />
                        </TableCell>
                    </TableRow>
                 ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                            Please select a course to view the roster.
                        </TableCell>
                    </TableRow>
                 ) : filteredStudents.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                            No students match the current filters.
                        </TableCell>
                    </TableRow>
                 ) : (
                    filteredStudents.map(student => (
                        <TableRow key={student.id}>
                            <TableCell className="font-medium">{student.displayName || 'N/A'}</TableCell>
                            <TableCell>{student.email}</TableCell>
                            <TableCell><Badge variant={statusVariant[student.admissionStatus as keyof typeof statusVariant] || 'outline'} className="capitalize">{student.admissionStatus?.replace('_', ' ')}</Badge></TableCell>
                            <TableCell className="text-right">
                                <Button variant="outline" size="sm">View Profile</Button>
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
