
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
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, query, where, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Loader, Upload, Download, Save } from 'lucide-react';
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

type GradeState = {
    [studentId: string]: {
        ia1: number | string;
        ia2: number | string;
        lab: number | string;
    }
}

function UploadMarksDialog({ program, semester, course, disabled }: { program?: string, semester?: number | string, course?: string, disabled: boolean }) {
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
                        Upload a CSV file with student UIDs and their corresponding marks for the selected course.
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

function GradebookRow({ student, courseId, initialGrade, onGradeChange }: { student: any, courseId: string, initialGrade: any, onGradeChange: (studentId: string, field: 'ia1' | 'ia2' | 'lab', value: string) => void }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = React.useState(false);
    
    const { ia1, ia2, lab } = initialGrade;
    
    const handleSave = async () => {
        if (!firestore) return;
        setIsSaving(true);
        
        const gradeId = `${student.uid}_${courseId}`;
        const gradeRef = doc(firestore, 'grades', gradeId);

        const gradeData = {
            studentId: student.uid,
            courseId: courseId,
            ia1: ia1 === '' ? null : Number(ia1),
            ia2: ia2 === '' ? null : Number(ia2),
            lab: lab === '' ? null : Number(lab),
            updatedAt: serverTimestamp(),
        };

        try {
            await setDoc(gradeRef, gradeData, { merge: true });
            toast({ title: "Grades Saved", description: `Marks for ${student.displayName} have been updated.` });
        } catch(e) {
            console.error(e);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: gradeRef.path,
                operation: 'update',
                requestResourceData: gradeData
            }));
        } finally {
            setIsSaving(false);
        }
    }
    
    const average = React.useMemo(() => {
        const num1 = Number(ia1);
        const num2 = Number(ia2);
        const count = (ia1 !== '' ? 1 : 0) + (ia2 !== '' ? 1 : 0);
        if (count === 0) return 'N/A';
        return ((num1 || 0) + (num2 || 0)) / count;
    }, [ia1, ia2]);

    return (
        <TableRow>
            <TableCell className="font-medium">{student.displayName}</TableCell>
            <TableCell className="font-mono text-xs hidden md:table-cell">{student.uid}</TableCell>
            <TableCell className="text-center">
                <Input 
                    type="number" 
                    className="w-20 mx-auto text-center"
                    value={ia1}
                    onChange={(e) => onGradeChange(student.uid, 'ia1', e.target.value)}
                />
            </TableCell>
            <TableCell className="text-center">
                 <Input 
                    type="number" 
                    className="w-20 mx-auto text-center"
                    value={ia2}
                    onChange={(e) => onGradeChange(student.uid, 'ia2', e.target.value)}
                />
            </TableCell>
            <TableCell className="text-center hidden sm:table-cell">
                 <Input 
                    type="number" 
                    className="w-20 mx-auto text-center"
                    value={lab}
                    onChange={(e) => onGradeChange(student.uid, 'lab', e.target.value)}
                />
            </TableCell>
            <TableCell className="text-right font-bold font-mono hidden sm:table-cell">
                {average}
            </TableCell>
             <TableCell className="text-right">
                <Button size="sm" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? <Loader className="animate-spin h-4 w-4"/> : <Save className="h-4 w-4"/>}
                </Button>
            </TableCell>
        </TableRow>
    )
}


export default function FacultyGradebookPage() {
    const { firestore, user } = useFirebase();
    const [selectedProgram, setSelectedProgram] = React.useState<string | null>(null);
    const [selectedSemester, setSelectedSemester] = React.useState<string | null>(null);
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);

    const [students, setStudents] = React.useState<any[]>([]);
    const [isLoadingStudents, setIsLoadingStudents] = React.useState(false);
    const [grades, setGrades] = React.useState<GradeState>({});

    const { toast } = useToast();
    
    const allCoursesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]);
    const { data: allCourses, isLoading: isLoadingAllCourses } = useQuery(allCoursesQuery);
    
    const programsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'programs') : null, [firestore]);
    const { data: programsData, isLoading: isLoadingPrograms } = useQuery(programsQuery);

    const { semesters, currentCourses } = React.useMemo(() => {
        if (!allCourses) return { semesters: [], coursesBySemester: {}, currentCourses: [] };
        
        const programCourses = allCourses.filter(c => c.program === selectedProgram);
        const semesterSet = new Set<number>();
        programCourses.forEach(c => semesterSet.add(c.semester));

        const sortedSemesters = Array.from(semesterSet).sort((a, b) => a - b);
        
        const coursesForSelectedSemester = selectedSemester 
            ? programCourses.filter(c => c.semester === parseInt(selectedSemester))
            : [];

        return { semesters: sortedSemesters, currentCourses: coursesForSelectedSemester };
    }, [allCourses, selectedProgram, selectedSemester]);


    React.useEffect(() => {
        const fetchStudentsAndGrades = async () => {
            if (!firestore || !selectedCourseId) {
                setStudents([]);
                setGrades({});
                return;
            }
            
            const selectedCourse = allCourses?.find(c => c.id === selectedCourseId);
            if (!selectedCourse?.program) return;

            setIsLoadingStudents(true);
            setStudents([]);
            setGrades({});
            
            try {
                const studentQuery = query(collection(firestore, 'students'), where('program', '==', selectedCourse.program));
                const studentProfilesSnapshot = await getDocs(studentQuery);
                const studentUserIds = studentProfilesSnapshot.docs.map(d => d.data().userId);

                if (studentUserIds.length === 0) {
                     setStudents([]);
                     setIsLoadingStudents(false);
                     return;
                }

                const usersQuery = query(collection(firestore, 'users'), where('uid', 'in', studentUserIds));
                const usersSnapshot = await getDocs(usersQuery);
                const studentList = usersSnapshot.docs.map(doc => ({ ...doc.data() }));
                setStudents(studentList);
                
                // Fetch grades for these students for this course
                const gradesQuery = query(collection(firestore, 'grades'), where('courseId', '==', selectedCourseId), where('studentId', 'in', studentUserIds));
                const gradesSnapshot = await getDocs(gradesQuery);
                
                const gradesMap: GradeState = {};
                gradesSnapshot.forEach(doc => {
                    const data = doc.data();
                    gradesMap[data.studentId] = {
                        ia1: data.ia1 ?? '',
                        ia2: data.ia2 ?? '',
                        lab: data.lab ?? '',
                    };
                });

                // Initialize grades for all students
                const initialGrades: GradeState = {};
                studentList.forEach(student => {
                    initialGrades[student.uid] = gradesMap[student.uid] || { ia1: '', ia2: '', lab: '' };
                });
                setGrades(initialGrades);


            } catch (error) {
                console.error("Error fetching data:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load student or grade data.' });
            } finally {
                setIsLoadingStudents(false);
            }
        };

        fetchStudentsAndGrades();
    }, [selectedCourseId, firestore, toast, allCourses]);

    const selectedCourse = allCourses?.find(c => c.id === selectedCourseId);
    
     const handleGradeChange = (studentId: string, field: 'ia1' | 'ia2' | 'lab', value: string) => {
        setGrades(prev => ({
            ...prev,
            [studentId]: {
                ...prev[studentId],
                [field]: value
            }
        }))
    };

    const handleProgramChange = (program: string) => {
        setSelectedProgram(program);
        setSelectedSemester(null);
        setSelectedCourseId(null);
    }
    
    const handleSemesterChange = (semester: string) => {
        setSelectedSemester(semester);
        setSelectedCourseId(null);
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
                    <SelectTrigger className="w-full md:w-auto md:min-w-[240px]">
                        <SelectValue placeholder={isLoadingPrograms ? "Loading..." : "Select Program (Branch)"} />
                    </SelectTrigger>
                    <SelectContent>
                        {programsData?.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select onValueChange={handleSemesterChange} value={selectedSemester || ''} disabled={!selectedProgram || isLoadingAllCourses}>
                    <SelectTrigger className="w-full md:w-[180px]">
                        <SelectValue placeholder={isLoadingAllCourses ? "Loading..." : "Select Semester"} />
                    </SelectTrigger>
                    <SelectContent>
                        {semesters.map(s => <SelectItem key={s} value={String(s)}>Semester {s}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={!selectedSemester}>
                    <SelectTrigger className="w-full md:w-auto md:min-w-[280px]">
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
                  <TableHead className="hidden md:table-cell">UID</TableHead>
                  <TableHead className="text-center">IA 1</TableHead>
                  <TableHead className="text-center">IA 2</TableHead>
                  <TableHead className="text-center hidden sm:table-cell">Lab</TableHead>
                  <TableHead className="text-right font-bold hidden sm:table-cell">IA Average</TableHead>
                  <TableHead className="text-right">Save</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {isLoadingStudents ? (
                    <TableRow>
                        <TableCell colSpan={7} className="text-center h-24">
                            <Loader className="mx-auto animate-spin" />
                        </TableCell>
                    </TableRow>
                 ) : !selectedCourseId ? (
                     <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground h-24">
                            Please select a course to view the gradebook.
                        </TableCell>
                    </TableRow>
                 ) : students.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground h-24">
                            No students enrolled for the selected criteria.
                        </TableCell>
                    </TableRow>
                 ) : (
                    students.map(student => (
                        <GradebookRow 
                            key={student.uid} 
                            student={student} 
                            courseId={selectedCourseId!}
                            initialGrade={grades[student.uid] || {ia1: '', ia2: '', lab: ''}}
                            onGradeChange={handleGradeChange}
                        />
                    ))
                 )}
              </TableBody>
            </Table>
             <div className="mt-4 flex justify-end">
                <Button disabled={!selectedCourseId || students.length === 0}>Save All Changes</Button>
            </div>
          </CardContent>
        </Card>
    </>
  );
}
