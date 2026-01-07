
'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader, Sparkles, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from 'zod';
import { useToast } from "@/hooks/use-toast";
import { generateAssignmentQuestionsByCourse, GenerateAssignmentQuestionsByCourseOutput } from '@/ai/flows/ai-generate-assignment-questions-by-course';
import { useFirebase, useQuery, useMemoFirebase, useUser, useDoc } from "@/firebase";
import { collection, query, where, doc } from 'firebase/firestore';

const assignmentGeneratorSchema = z.object({
  course: z.string().min(1, "Please select a course"),
  semester: z.string().min(1, "Semester is required"),
  branch: z.string().min(1, "Branch is required"),
  syllabus: z.any().optional(),
});

type AssignmentGeneratorValues = z.infer<typeof assignmentGeneratorSchema>;

export default function AssignmentGenerationPage() {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [generatedQuestions, setGeneratedQuestions] = React.useState<GenerateAssignmentQuestionsByCourseOutput | null>(null);
  const [syllabusText, setSyllabusText] = React.useState<string | null>(null);
  const [syllabusFileName, setSyllabusFileName] = React.useState<string | null>(null);

  const { firestore, user } = useFirebase();
  
  // 1. Fetch faculty profile to get assigned courses
  const facultyProfileRef = useMemoFirebase(() => {
      if (!firestore || !user) return null;
      return doc(firestore, 'faculties', user.uid);
  }, [firestore, user]);
  const { data: facultyProfile, isLoading: isLoadingFaculty } = useDoc(facultyProfileRef);
  const assignedCourseIds = facultyProfile?.courses || [];

  // 2. Fetch assigned courses
  const coursesQuery = useMemoFirebase(() => {
      if (!firestore || assignedCourseIds.length === 0) return null;
      return query(collection(firestore, 'courses'), where('__name__', 'in', assignedCourseIds));
  }, [firestore, assignedCourseIds]);
  const { data: assignedCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);


  const form = useForm<AssignmentGeneratorValues>({
    resolver: zodResolver(assignmentGeneratorSchema),
    defaultValues: {
      course: '',
      semester: '',
      branch: '',
    },
  });

  const syllabusFileRef = form.register("syllabus");

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSyllabusFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setSyllabusText(text);
      };
      reader.readAsText(file);
    } else {
        setSyllabusFileName(null);
        setSyllabusText(null);
    }
  };


  const onSubmit = async (data: AssignmentGeneratorValues) => {
    if (!syllabusText) {
        toast({
            variant: "destructive",
            title: "Syllabus Required",
            description: "Please upload a syllabus file to generate questions."
        });
        return;
    }
    
    setIsLoading(true);
    setGeneratedQuestions(null);
    try {
      const result = await generateAssignmentQuestionsByCourse({
          ...data,
          syllabusText: syllabusText,
      });
      setGeneratedQuestions(result);
      setOpen(true);
    } catch (error) {
      console.error("Error generating assignment:", error);
      toast({ variant: "destructive", title: "Generation Failed", description: "Could not generate assignment questions." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">AI Assignment Generator</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Generate Assignment Questions</CardTitle>
          <CardDescription>Upload a syllabus and generate relevant questions based on course, semester, and branch.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-w-lg">
              <FormField
                control={form.control}
                name="course"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Course</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingCourses || isLoadingFaculty}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {(assignedCourses || []).map(c => <SelectItem key={c.id} value={c.name}>{c.name} ({c.code})</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="semester"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Semester</FormLabel>
                      <FormControl><Input {...field} placeholder="e.g., 5" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="branch"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Branch</FormLabel>
                      <FormControl><Input {...field} placeholder="e.g., Computer Science" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               <FormField
                control={form.control}
                name="syllabus"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Syllabus</FormLabel>
                    <FormControl>
                        <div className="relative">
                            <Input type="file" {...syllabusFileRef} onChange={handleFileChange} className="pl-12"/>
                            <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        </div>
                    </FormControl>
                    {syllabusFileName && <FormDescription>Uploaded: {syllabusFileName}</FormDescription>}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="mr-2 h-4 w-4" /> Generate Questions</>}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Dialog open={open && !!generatedQuestions} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Generated Assignment Questions</DialogTitle>
            <DialogDescription>
              Here are the AI-generated questions for {form.getValues('course')}.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto p-1">
            <div className="prose dark:prose-invert">
              {generatedQuestions?.questions.map((q, index) => (
                <div key={index} className="mb-4">
                  <p><strong>{index + 1}. {q.questionText}</strong></p>
                  {q.options && (
                    <ul className="list-disc pl-5">
                      {q.options.map((opt, i) => <li key={i}>{opt}</li>)}
                    </ul>
                  )}
                  <p className="text-primary"><em>Answer: {q.correctAnswer}</em></p>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
