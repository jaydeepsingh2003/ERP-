
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader, Sparkles, Bot, Save } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateTimetable, GenerateTimetableOutput, GenerateTimetableInput } from '@/ai/flows/ai-timetable-generation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function TimetableGenerationPage() {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = React.useState(false);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [aiResult, setAiResult] = React.useState<GenerateTimetableOutput | null>(null);
    const [selectedBlockId, setSelectedBlockId] = React.useState<string | null>(null);
    const [selectedBlockType, setSelectedBlockType] = React.useState<'regular' | 'exam' | 'all'>('all');

    // Fetch all necessary data
    const blocksQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'blocks'), where('status', '==', 'draft')) : null, [firestore]);
    const { data: draftBlocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);

    const filteredBlocks = React.useMemo(() => {
        if (!draftBlocks) return [];
        if (selectedBlockType === 'all') return draftBlocks;
        return draftBlocks.filter(b => b.type === selectedBlockType);
    }, [draftBlocks, selectedBlockType]);

    const coursesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const roomsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rooms') : null, [firestore]);
    const { data: rooms, isLoading: isLoadingRooms } = useQuery(roomsQuery);

    const facultyQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'users'), where('role', '==', 'faculty')) : null, [firestore]);
    const { data: faculty, isLoading: isLoadingFaculty } = useQuery(facultyQuery);
    
    const studentsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'students') : null, [firestore]);
    const { data: students, isLoading: isLoadingStudents } = useQuery(studentsQuery);
    
    const studentCounts = React.useMemo(() => {
        if (!students) return {};
        const counts: Record<string, number> = {};
        students.forEach(s => {
            if (s.program) {
                counts[s.program] = (counts[s.program] || 0) + 1;
            }
        });
        return counts;
    }, [students]);

    const selectedBlock = draftBlocks?.find(b => b.id === selectedBlockId);

    const handleGenerate = async () => {
        if (!selectedBlock || !courses || !rooms || !faculty || !students) {
            setError("Required data is not available. Please ensure block, courses, rooms, and faculty are loaded.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setAiResult(null);

        const input: GenerateTimetableInput = {
            block: JSON.stringify(selectedBlock, null, 2),
            courses: JSON.stringify(courses, null, 2),
            rooms: JSON.stringify(rooms, null, 2),
            faculty: JSON.stringify(faculty, null, 2),
            studentCounts: JSON.stringify(studentCounts, null, 2),
        };

        try {
            const result = await generateTimetable(input);
            setAiResult(result);
            toast({ title: 'Timetable Generated', description: 'AI has proposed a new schedule. Review and save.' });
        } catch (e) {
            console.error(e);
            setError("Failed to generate timetable. The AI model may have encountered an issue.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleSaveSchedule = async () => {
        if (!aiResult || !firestore) return;
        
        setIsSaving(true);
        try {
            const timetableRef = collection(firestore, 'timetables');
            
            // Batch write would be more efficient for large schedules
            for(const entry of aiResult.timetable) {
                 const entryData = { ...entry, createdAt: serverTimestamp() };
                 await addDoc(timetableRef, entryData).catch((err) => {
                     const permissionError = new FirestorePermissionError({
                        path: timetableRef.path,
                        operation: 'create',
                        requestResourceData: entryData,
                    });
                    errorEmitter.emit('permission-error', permissionError);
                 });
            }
            toast({ title: 'Schedule Saved', description: 'The generated timetable has been saved successfully.' });
        } catch(e) {
            console.error(e);
            toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save the new timetable.'});
        } finally {
            setIsSaving(false);
        }
    }
    
    const scheduleBySlot = React.useMemo(() => {
        if (!aiResult) return {};
        const schedule: Record<string, Record<string, any[]>> = {};

        aiResult.timetable.forEach(entry => {
            if (!schedule[entry.timeSlot]) {
                schedule[entry.timeSlot] = {};
            }
            const dayKey = entry.day.toLowerCase();
            if (!schedule[entry.timeSlot][dayKey]) {
                schedule[entry.timeSlot][dayKey] = [];
            }
            schedule[entry.timeSlot][dayKey].push({
                courseCode: courses?.find(c => c.id === entry.courseId)?.code || '?',
                facultyName: faculty?.find(f => f.uid === entry.facultyId)?.displayName || '?',
                roomLocation: rooms?.find(r => r.id === entry.roomId)?.location || '?',
            });
        });
        return schedule;
    }, [aiResult, courses, faculty, rooms]);

    const slots = selectedBlock ? selectedBlock.slots.sort() : [];
    const dataIsLoading = isLoadingBlocks || isLoadingCourses || isLoadingRooms || isLoadingFaculty || isLoadingStudents;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">AI Timetable Generation</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Generate a New Timetable</CardTitle>
          <CardDescription>
            Select a 'draft' scheduling block and let the AI create an optimized, conflict-free timetable.
          </CardDescription>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 items-end">
            <div className="space-y-2">
                <Label>Block Type</Label>
                <Select onValueChange={(value) => setSelectedBlockType(value as any)} value={selectedBlockType} disabled={isLoadingBlocks}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select Block Type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="regular">Regular Classes</SelectItem>
                        <SelectItem value="exam">Exams</SelectItem>
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Draft Block</Label>
                <Select onValueChange={setSelectedBlockId} value={selectedBlockId || ''} disabled={isLoadingBlocks || !selectedBlockType}>
                    <SelectTrigger>
                        <SelectValue placeholder={isLoadingBlocks ? "Loading blocks..." : "Select a Draft Block"} />
                    </SelectTrigger>
                    <SelectContent>
                        {filteredBlocks?.map(b => <SelectItem key={b.id} value={b.id}>Block starting {b.dateRange.start.toDate().toLocaleDateString()}</SelectItem>)}
                    </SelectContent>
                </Select>
             </div>
            <Button onClick={handleGenerate} disabled={isLoading || dataIsLoading || !selectedBlockId}>
                {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Generating...</> : <><Bot className="mr-2 h-4 w-4" /> Generate Schedule</>}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
            {error && <Alert variant="destructive"><AlertTitle>Generation Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

            {!aiResult && !isLoading && (
                <div className="text-center py-16 text-muted-foreground">
                    <Sparkles className="mx-auto h-12 w-12" />
                    <p className="mt-4">Generated timetable will appear here after selection.</p>
                </div>
            )}
            
            {isLoading && (
                 <div className="flex items-center justify-center py-16">
                    <Loader className="h-10 w-10 animate-spin text-primary" />
                 </div>
            )}

            {aiResult && (
                <>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Time Slot</TableHead>
                            {daysOfWeek.map(day => <TableHead key={day}>{day}</TableHead>)}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {slots.map(slot => (
                            <TableRow key={slot}>
                                <TableCell className="font-mono text-xs">{slot}</TableCell>
                                {daysOfWeek.map(day => (
                                    <TableCell key={day}>
                                        {scheduleBySlot[slot]?.[day.toLowerCase()]?.map((entry, i) => (
                                            <div key={i} className="text-xs p-1 rounded-md bg-muted mb-1">
                                                <p className="font-bold">{entry.courseCode}</p>
                                                <p>{entry.facultyName}</p>
                                                <p><Badge variant="outline">{entry.roomLocation}</Badge></p>
                                            </div>
                                        ))}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                <div className="flex justify-end mt-4">
                    <Button onClick={handleSaveSchedule} disabled={isSaving}>
                        {isSaving ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Saving...</> : <><Save className="mr-2 h-4 w-4"/> Save Schedule</>}
                    </Button>
                </div>
                </>
            )}
        </CardContent>
      </Card>
    </>
  );
}
