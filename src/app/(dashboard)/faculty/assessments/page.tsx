'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader, Sparkles, PlusCircle } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useQuery, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateAssessmentQuestions, GenerateAssessmentQuestionsOutput, GenerateAssessmentQuestionsInput } from '@/ai/flows/ai-generate-assessment-questions';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

function GenerateAssessmentDialog({ myCourses, isLoadingCourses }: { myCourses: any[], isLoadingCourses: boolean }) {
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const [open, setOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [generatedQuestions, setGeneratedQuestions] = React.useState<GenerateAssessmentQuestionsOutput | null>(null);

  const [selectedCourseId, setSelectedCourseId] = React.useState<string>('');
  const [selectedCLO, setSelectedCLO] = React.useState<string>('');
  const [questionType, setQuestionType] = React.useState<GenerateAssessmentQuestionsInput['questionType']>('multiple-choice');
  const [numQuestions, setNumQuestions] = React.useState<number>(3);
  const [difficulty, setDifficulty] = React.useState<GenerateAssessmentQuestionsInput['difficulty']>('medium');
  const [assessmentTitle, setAssessmentTitle] = React.useState('');
  
  const selectedCourse = myCourses.find(c => c.id === selectedCourseId);
  const cloOptions = selectedCourse?.clo || [];

  const handleGenerate = async () => {
    if (!selectedCLO) {
        toast({variant: 'destructive', title: 'Error', description: 'Please select a Course Learning Outcome.'});
        return;
    }
    setIsLoading(true);
    setGeneratedQuestions(null);
    try {
      const result = await generateAssessmentQuestions({
        cloDescription: selectedCLO,
        questionType,
        numQuestions,
        difficulty,
      });
      setGeneratedQuestions(result);
      toast({ title: 'Success', description: `Generated ${result.questions.length} questions.` });
    } catch (error) {
      console.error("Error generating questions:", error);
      toast({ variant: 'destructive', title: 'Generation Failed', description: 'Could not generate questions. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveAssessment = async () => {
    if (!firestore || !selectedCourseId || !assessmentTitle || !generatedQuestions) {
        toast({variant: 'destructive', title: 'Error', description: 'Please provide a title and generate questions before saving.'});
        return;
    }

    const assessmentData = {
        courseId: selectedCourseId,
        title: assessmentTitle,
        totalMarks: generatedQuestions.questions.length * 10, // Assuming 10 marks per question
        questions: generatedQuestions.questions,
        createdAt: serverTimestamp(),
    };

    const assessmentsRef = collection(firestore, 'assessments');

    try {
        await addDoc(assessmentsRef, assessmentData);
        toast({ title: "Assessment Saved", description: `${assessmentTitle} has been created.`});
        setOpen(false);
    } catch (error) {
        console.error("Error saving assessment:", error);
        const permissionError = new FirestorePermissionError({
            path: assessmentsRef.path,
            operation: 'create',
            requestResourceData: assessmentData,
        });
        errorEmitter.emit('permission-error', permissionError);
    }
  }
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><PlusCircle className="mr-2 h-4 w-4"/> New Assessment</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>AI Assessment Generator</DialogTitle>
          <DialogDescription>
            Generate and save a new assessment for one of your courses.
          </DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-6 py-4 items-start">
            <div className="space-y-4">
                 <div className="space-y-2">
                    <Label>Assessment Title</Label>
                    <Input placeholder="e.g., Quiz 1" value={assessmentTitle} onChange={e => setAssessmentTitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label>Course</Label>
                    <Select onValueChange={setSelectedCourseId} value={selectedCourseId} disabled={isLoadingCourses || isLoading}>
                        <SelectTrigger><SelectValue placeholder={isLoadingCourses ? "Loading..." : "Select a course"} /></SelectTrigger>
                        <SelectContent>
                            {myCourses.map(c => <SelectItem key={c.id} value={c.id}>{c.code} - {c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label>Course Learning Outcome (CLO)</Label>
                    <Select onValueChange={setSelectedCLO} value={selectedCLO} disabled={!selectedCourseId || cloOptions.length === 0 || isLoading}>
                        <SelectTrigger><SelectValue placeholder={!selectedCourseId ? "Select a course first" : "Select a CLO"} /></SelectTrigger>
                        <SelectContent>
                            {cloOptions.map((clo: any) => <SelectItem key={clo.code} value={clo.description}>{clo.code}: {clo.description}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label>Question Type</Label>
                    <Select onValueChange={(v) => setQuestionType(v as any)} value={questionType} disabled={isLoading}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="multiple-choice">Multiple Choice</SelectItem>
                            <SelectItem value="short-answer">Short Answer</SelectItem>
                            <SelectItem value="true-false">True/False</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <div className="space-y-2">
                    <Label>Number of Questions</Label>
                    <Input type="number" min="1" max="10" value={numQuestions} onChange={e => setNumQuestions(Number(e.target.value))} disabled={isLoading}/>
                </div>
                 <div className="space-y-2">
                    <Label>Difficulty Level</Label>
                    <Select onValueChange={(v) => setDifficulty(v as any)} value={difficulty} disabled={isLoading}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="easy">Easy</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="hard">Hard</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                 <Button onClick={handleGenerate} disabled={isLoading || !selectedCLO}>
                    {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="mr-2 h-4 w-4" /> Generate Questions</>}
                </Button>
            </div>
            <Card className="min-h-[300px]">
                <CardHeader>
                    <CardTitle className="text-base">Generated Questions</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading && <div className="flex justify-center items-center py-10"><Loader className="h-8 w-8 animate-spin" /></div>}
                    {!isLoading && !generatedQuestions && <p className="text-center text-sm text-muted-foreground py-10">Results will appear here.</p>}
                     {generatedQuestions && (
                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-4">
                            {generatedQuestions.questions.map((q, index) => (
                                <div key={index} className="border p-3 rounded-lg bg-muted/50 text-sm">
                                    <p className="font-semibold">{index + 1}. {q.questionText}</p>
                                    {q.options && (
                                        <ul className="list-disc pl-5 mt-2 space-y-1">
                                            {q.options.map((opt, i) => (
                                                <li key={i} className={opt === q.correctAnswer ? 'text-primary font-bold' : ''}>
                                                    {opt}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                    <p className="text-sm mt-2 text-primary"><strong>Correct Answer:</strong> {q.correctAnswer}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
          <Button onClick={handleSaveAssessment} disabled={!generatedQuestions}>Save Assessment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


export default function FacultyAssessmentsPage() {
    const { firestore, user } = useFirebase();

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
    
    const assessmentsQuery = useMemoFirebase(() => {
        if (!firestore || !facultyProfile?.courses || facultyProfile.courses.length === 0) return null;
        return query(collection(firestore, 'assessments'), where('courseId', 'in', facultyProfile.courses));
    }, [firestore, facultyProfile]);
    const { data: assessments, isLoading: isLoadingAssessments } = useQuery(assessmentsQuery);

    const assessmentsByCourse = React.useMemo(() => {
        if (!assessments) return new Map();
        const map = new Map<string, any[]>();
        assessments.forEach(assessment => {
            const courseAssessments = map.get(assessment.courseId) || [];
            courseAssessments.push(assessment);
            map.set(assessment.courseId, courseAssessments);
        });
        return map;
    }, [assessments]);

    const isLoading = isLoadingFacultyProfile || isLoadingCourses || isLoadingAssessments;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Assessments</h1>
        <GenerateAssessmentDialog myCourses={myCourses || []} isLoadingCourses={isLoading} />
      </div>
      <Card>
        <CardHeader>
            <CardTitle>My Assessments</CardTitle>
            <CardDescription>A list of quizzes, assignments, and exams for your courses.</CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading ? <div className="flex justify-center p-8"><Loader className="animate-spin" /></div> :
            <Accordion type="multiple" className="w-full">
                {(myCourses || []).map(course => {
                    const courseAssessments = assessmentsByCourse.get(course.id) || [];
                    return (
                    <AccordionItem key={course.id} value={course.id}>
                        <AccordionTrigger>{course.code} - {course.name}</AccordionTrigger>
                        <AccordionContent>
                           {courseAssessments.length > 0 ? (
                                <div className="space-y-2 pl-4">
                                    {courseAssessments.map(assessment => (
                                        <div key={assessment.id} className="border p-3 rounded-md">
                                            <p className="font-semibold">{assessment.title}</p>
                                            <p className="text-sm text-muted-foreground">{assessment.questions.length} questions, {assessment.totalMarks} total marks.</p>
                                        </div>
                                    ))}
                                </div>
                           ) : (
                                <div className="text-center text-muted-foreground p-8">
                                    No assessments created for this course yet.
                                </div>
                           )}
                        </AccordionContent>
                    </AccordionItem>
                )})}
             </Accordion>
            }
        </CardContent>
      </Card>
    </>
  );
}
