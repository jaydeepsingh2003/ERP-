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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader, Sparkles } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { generateAssessmentQuestions, GenerateAssessmentQuestionsOutput, GenerateAssessmentQuestionsInput } from '@/ai/flows/ai-generate-assessment-questions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

export default function FacultyAssessmentsPage() {
    const { firestore, user } = useFirebase();
    const { toast } = useToast();
    
    // State for UI controls
    const [selectedCourseId, setSelectedCourseId] = React.useState<string | null>(null);
    const [selectedClo, setSelectedClo] = React.useState<string>('');
    const [questionType, setQuestionType] = React.useState<GenerateAssessmentQuestionsInput['questionType']>('multiple-choice');
    const [numQuestions, setNumQuestions] = React.useState<number>(3);
    const [difficulty, setDifficulty] = React.useState<GenerateAssessmentQuestionsInput['difficulty']>('medium');
    
    // State for AI results
    const [isLoading, setIsLoading] = React.useState(false);
    const [generatedQuestions, setGeneratedQuestions] = React.useState<GenerateAssessmentQuestionsOutput | null>(null);

    // Fetch courses assigned to the current faculty member
    const facultyCoursesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        // This assumes a `facultyId` field on the course documents.
        // If your structure is different (e.g., an array of course IDs on a faculty doc), this query needs to be adjusted.
        return query(collection(firestore, 'courses'), where('facultyId', '==', user.uid));
    }, [firestore, user]);
    const { data: myCourses, isLoading: isLoadingCourses } = useQuery(facultyCoursesQuery);

    const selectedCourse = myCourses?.find(c => c.id === selectedCourseId);

    const handleGenerate = async () => {
        if (!selectedClo) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please select a Course Learning Outcome.' });
            return;
        }
        
        setIsLoading(true);
        setGeneratedQuestions(null);
        try {
            const result = await generateAssessmentQuestions({
                cloDescription: selectedClo,
                questionType,
                numQuestions,
                difficulty
            });
            setGeneratedQuestions(result);
             toast({ title: 'Success', description: `Generated ${result.questions.length} questions.` });
        } catch (error) {
            console.error("Error generating questions:", error);
            toast({ variant: 'destructive', title: 'Generation Failed', description: 'Could not generate questions. Please try again.' });
        } finally {
            setIsLoading(false);
        }
    }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">AI Assessment Generator</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Generate Assessment Questions</CardTitle>
          <CardDescription>
            Select a course and a learning outcome to generate quiz or exam questions using AI.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                 <div className="space-y-2">
                    <Label>1. Select Course</Label>
                    <Select onValueChange={setSelectedCourseId} value={selectedCourseId || ''} disabled={isLoadingCourses}>
                        <SelectTrigger>
                            <SelectValue placeholder={isLoadingCourses ? "Loading..." : "Select a course"} />
                        </SelectTrigger>
                        <SelectContent>
                            {isLoadingCourses ? (
                                <div className="flex items-center justify-center p-2"><Loader className="animate-spin h-4 w-4" /></div>
                            ) : myCourses && myCourses.length > 0 ? (
                                myCourses.map(course => (
                                    <SelectItem key={course.id} value={course.id}>{course.code} - {course.name}</SelectItem>
                                ))
                            ) : (
                                <SelectItem value="none" disabled>No courses assigned</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>
                
                 <div className="space-y-2 lg:col-span-2">
                    <Label>2. Select Course Learning Outcome (CLO)</Label>
                    <Select onValueChange={setSelectedClo} value={selectedClo} disabled={!selectedCourse}>
                        <SelectTrigger>
                            <SelectValue placeholder={selectedCourse ? "Select a CLO" : "Select a course first"} />
                        </SelectTrigger>
                        <SelectContent>
                            {selectedCourse && selectedCourse.clo && selectedCourse.clo.length > 0 ? (
                                selectedCourse.clo.map((outcome: any, index: number) => (
                                    <SelectItem key={index} value={outcome.description}>{outcome.code}: {outcome.description}</SelectItem>
                                ))
                            ) : (
                                <SelectItem value="none" disabled>No CLOs defined for this course</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                </div>

                 <div className="space-y-2">
                    <Label>3. Select Question Type</Label>
                    <Select onValueChange={(v) => setQuestionType(v as any)} value={questionType}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="multiple-choice">Multiple Choice</SelectItem>
                            <SelectItem value="short-answer">Short Answer</SelectItem>
                            <SelectItem value="true-false">True/False</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                 <div className="space-y-2">
                    <Label>4. Number of Questions</Label>
                    <Input type="number" min="1" max="10" value={numQuestions} onChange={e => setNumQuestions(Number(e.target.value))} />
                </div>
                
                 <div className="space-y-2">
                    <Label>5. Difficulty Level</Label>
                    <Select onValueChange={(v) => setDifficulty(v as any)} value={difficulty}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="easy">Easy</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="hard">Hard</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div>
                <Button onClick={handleGenerate} disabled={isLoading || !selectedClo}>
                    {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="mr-2 h-4 w-4" /> Generate Questions</>}
                </Button>
            </div>
        </CardContent>
      </Card>

      {generatedQuestions && (
        <Card>
            <CardHeader>
                <CardTitle>Generated Questions</CardTitle>
                <CardDescription>
                    Review the AI-generated questions below for the CLO: "{selectedClo}"
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {generatedQuestions.questions.map((q, index) => (
                        <div key={index} className="border p-4 rounded-lg bg-muted/50">
                            <p className="font-semibold">{index + 1}. {q.questionText}</p>
                            {q.options && (
                                <ul className="list-disc pl-5 mt-2 space-y-1 text-sm">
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
            </CardContent>
        </Card>
      )}
    </>
  );
}
