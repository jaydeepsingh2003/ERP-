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
import { Loader, Upload, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from '@/components/ui/label';

function UploadMarksDialog({ program, semester, course, disabled }: { program?: string, semester?: number, course?: string, disabled: boolean }) {
    const { toast } = useToast();

    const handleUpload = () => {
        // Placeholder for upload logic
        toast({
            title: "Upload Successful (Simulated)",
            description: "The marks have been uploaded and are being processed.",
        });
    }

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button disabled={disabled}><Upload className="mr-2 h-4 w-4"/> Upload Marks</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Upload Student Marks</DialogTitle>
                    <DialogDescription>
                        Upload a CSV file with student USNs and their corresponding marks for the selected course.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="program" className="text-right">Program</Label>
                        <Input id="program" value={program || ''} disabled className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="semester" className="text-right">Semester</Label>
                        <Input id="semester" value={semester || ''} disabled className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="course" className="text-right">Course</Label>
                        <Input id="course" value={course || ''} disabled className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="marks-file" className="text-right">Marks File</Label>
                        <Input id="marks-file" type="file" accept=".csv" className="col-span-3"/>
                    </div>
                     <div className="text-center text-sm text-muted-foreground">
                        <a href="/marks-template.csv" download className="underline flex items-center justify-center gap-1">
                            <Download className="h-3 w-3"/> Download CSV template
                        </a>
                     </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleUpload}>Upload File</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function FacultyGradebookPage() {
    const { firestore, user } = useFirebase();
    const [selectedProgram, setSelectedProgram] = React.useState<string | null>(null);
    const [selectedSemester, setSelectedSemester] = React.useState<string | null>(null);
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);

    const [students, setStudents] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);

    const { toast } = useToast();
    
    // 1. Fetch all courses to get available programs and semesters
    const allCoursesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'courses');
    }, [firestore]);
    const { data: allCourses, isLoading: isLoadingAllCourses } = useQuery(allCoursesQuery);
    
    // 2. Fetch all programs for the main filter
    const programsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'programs');
    }, [firestore]);
    const { data: programsData, isLoading: isLoadingPrograms } = useQuery(programsQuery);

    const { semestersByProgram, coursesByProgramAndSem } = React.useMemo(() => {
        if (!allCourses) return { semestersByProgram: {}, coursesByProgramAndSem: {} };
        const semestersByProgram: { [key: string]: number[] } = {};
        const coursesByProgramAndSem: { [key: string]: { [key: number]: any[] } } = {};

        allCourses.forEach(course => {
            if (!semestersByProgram[course.program]) semestersByProgram[course.program] = [];
            if (!semestersByProgram[course.program].includes(course.semester)) {
                semestersByProgram[course.program].push(course.semester);
            }
            if (!coursesByProgramAndSem[course.program]) coursesByProgramAndSem[course.program] = {};
            if (!coursesByProgramAndSem[course.program][course.semester]) coursesByProgramAndSem[course.program][course.semester] = [];
            coursesByProgramAndSem[course.program][course.semester].push(course);
        });
        
        for(const prog in semestersByProgram) {
            semestersByProgram[prog].sort((a,b) => a-b);
        }

        return { semestersByProgram, coursesByProgramAndSem };
    }, [allCourses]);


    React.useEffect(() => {
        const fetchStudents = async () => {
            if (!firestore || !selectedProgram || !selectedCourseId) {
                setStudents([]);
                return;
            }

            setIsLoadingStudents(true);
            setStudents([]);
            
            try {
                // Query students who are enrolled in the same program as the course
                const studentQuery = query(collection(firestore, 'students'), where('program', '==', selectedProgram));
                const querySnapshot = await getDocs(studentQuery);
                
                // Then, get the user details for each student
                const studentUserIds = querySnapshot.docs.map(d => d.data().userId);
                if (studentUserIds.length === 0) {
                     setStudents([]);
                     setIsLoadingStudents(false);
                     return;
                }

                const usersQuery = query(collection(firestore, 'users'), where('uid', 'in', studentUserIds));
                const usersSnapshot = await getDocs(usersQuery);

                const studentList = usersSnapshot.docs.map(doc => ({ ...doc.data(), usn: doc.id }));
                setStudents(studentList);

            } catch (error) {
                console.error("Error fetching students:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load students for this program.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudents();
    }, [selectedCourseId, selectedProgram, firestore, toast]);

    const currentSemesters = selectedProgram ? semestersByProgram[selectedProgram] || [] : [];
    const currentCourses = (selectedProgram && selectedSemester) ? coursesByProgramAndSem[selectedProgram]?.[parseInt(selectedSemester)] || [] : [];
    const selectedCourse = allCourses?.find(c => c.id === selectedCourseId);

    const handleProgramChange = (program: string) => {
        setSelectedProgram(program);
        setSelectedSemester(null);
        setSelectedCourseId(null);
        setStudents([]);
    }
    
    const handleSemesterChange = (semester: string) => {
        setSelectedSemester(semester);
        setSelectedCourseId(null);
        setStudents([]);
    }

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Gradebook</h1>
        <UploadMarksDialog 
            program={selectedCourse?.program}
            semester={selectedCourse?.semester}
            course={selectedCourse?.name}
            disabled={!selectedCourseId}
        />
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Manage Student Grades</CardTitle>
            <CardDescription>Select a program, semester, and course to view the gradebook and upload marks.</CardDescription>
            <div className="flex flex-col md:flex-row gap-4 pt-4">
               <Select onValueChange={handleProgramChange} value={selectedProgram || ''} disabled={isLoadingPrograms}>
                    <SelectTrigger className="w-full md:w-[240px]">
                        <SelectValue placeholder={isLoadingPrograms ? "Loading..." : "Select Program (Branch)"} />
                    </SelectTrigger>
                    <SelectContent>
                        {programsData?.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select onValueChange={handleSemesterChange} value={selectedSemester || ''} disabled={!selectedProgram}>
                    <SelectTrigger className="w-full md:w-[180px]">
                        <SelectValue placeholder="Select Semester" />
                    </SelectTrigger>
                    <SelectContent>
                        {currentSemesters.map(s => <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={!selectedSemester}>
                    <SelectTrigger className="w-full md:w-[280px]">
                        <SelectValue placeholder="Select Course" />
                    </SelectTrigger>
                    <SelectContent>
                        {currentCourses.map(c => <SelectItem key={c.id} value={c.id}>{c.code} - {c.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name</TableHead>
                  <TableHead>USN</TableHead>
                  <TableHead className="text-right">Marks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {isLoadingStudents ? (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center h-24">
                            <Loader className="mx-auto animate-spin" />
                        </TableCell>
                    </TableRow>
                 ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                            Please select a course to view the gradebook.
                        </TableCell>
                    </TableRow>
                 ) : students.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                            No students enrolled for the selected criteria.
                        </TableCell>
                    </TableRow>
                 ) : (
                    students.map(student => (
                        <TableRow key={student.uid}>
                            <TableCell className="font-medium">{student.displayName}</TableCell>
                            <TableCell className="font-mono text-xs">{student.usn}</TableCell>
                            <TableCell className="text-right">
                               <p className="text-sm text-muted-foreground">N/A</p>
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
