'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Loader, Sparkles } from 'lucide-react';
import { getPersonalizedLearningPath, PersonalizedLearningPathOutput } from '@/ai/flows/ai-personalized-learning-paths';
import { predictAttendance, PredictAttendanceOutput } from '@/ai/ai-predictive-attendance';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { ComboBox } from '@/components/ui/combobox';
import { ScrollArea } from '@/components/ui/scroll-area';


const poData = [
  { name: 'PO1', attainment: 85 },
  { name: 'PO2', attainment: 78 },
  { name: 'PO3', attainment: 92 },
  { name: 'PO4', attainment: 81 },
  { name: 'PO5', attainment: 75 },
  { name: 'PO6', attainment: 88 },
];


const learningStylesData = [
    { name: 'Visual', value: 45 },
    { name: 'Auditory', value: 30 },
    { name: 'Kinesthetic', value: 25 },
];
const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

function PersonalizedLearningPathDialog() {
  const [open, setOpen] = React.useState(false);
  const [learningPath, setLearningPath] = React.useState<PersonalizedLearningPathOutput | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>('');

  const { firestore } = useFirebase();
  const studentsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'student'));
  }, [firestore]);
  const { data: students, isLoading: isLoadingStudents } = useQuery(studentsQuery);

  const studentOptions = React.useMemo(() => {
    if (!students) return [];
    return students.map(s => ({ value: s.uid, label: s.displayName || s.email }));
  }, [students]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const performanceData = formData.get('performanceData') as string;
    const learningStyle = formData.get('learningStyle') as string;

    if (!selectedStudentId || !performanceData || !learningStyle) {
      setError("Please fill all fields.");
      return;
    }
    
    setIsLoading(true);
    setLearningPath(null);
    setError(null);
    
    try {
      const result = await getPersonalizedLearningPath({ studentId: selectedStudentId, performanceData, learningStyle });
      setLearningPath(result);
    } catch (e) {
      console.error(e);
      setError('Failed to generate learning path. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const resetState = () => {
    setLearningPath(null);
    setError(null);
    setIsLoading(false);
    setSelectedStudentId('');
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { setOpen(isOpen); if (!isOpen) resetState(); }}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Sparkles className="mr-2 h-4 w-4" /> Generate Learning Path
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Personalized Learning Path Generator</DialogTitle>
          <DialogDescription>
            Provide student details to generate a custom learning path with AI.
          </DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-6 py-4 items-start">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="studentId-lp">Student</Label>
                <ComboBox
                    options={studentOptions}
                    value={selectedStudentId}
                    onChange={setSelectedStudentId}
                    placeholder="Select student..."
                    searchPlaceholder="Search students..."
                    noResultsText="No students found."
                    disabled={isLoadingStudents || isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="performanceData-lp">Performance Data</Label>
                <Input id="performanceData-lp" name="performanceData" placeholder="e.g., Low in Math, High in Arts" disabled={isLoading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="learningStyle-lp">Learning Style</Label>
                <Select name="learningStyle" disabled={isLoading}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select style" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="visual">Visual</SelectItem>
                        <SelectItem value="auditory">Auditory</SelectItem>
                        <SelectItem value="kinesthetic">Kinesthetic</SelectItem>
                    </SelectContent>
                </Select>
              </div>
              <div>
                  <Button type="submit" disabled={isLoading || isLoadingStudents}>
                  {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : 'Generate Path'}
                  </Button>
              </div>
            </form>
            <Card className="bg-muted/50 h-full flex flex-col min-h-[300px]">
              <CardHeader>
                  <CardTitle className="text-base">AI Generated Path</CardTitle>
              </CardHeader>
              <CardContent className="flex-grow flex flex-col">
                  {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                  {isLoading && <div className="flex justify-center items-center flex-grow"><Loader className="animate-spin" /></div>}
                  {learningPath && (
                      <ScrollArea className="flex-grow">
                          <div className="space-y-4 pr-4">
                              <div>
                                  <h4 className="font-semibold">Path for {studentOptions.find(s => s.value === selectedStudentId)?.label}</h4>
                                  <p className="text-muted-foreground text-sm">{learningPath.recommendedPath}</p>
                              </div>
                              <div>
                                  <h4 className="font-semibold">Reasoning</h4>
                                  <p className="text-muted-foreground text-sm">{learningPath.reasoning}</p>
                              </div>
                          </div>
                      </ScrollArea>
                  )}
                  {!learningPath && !isLoading && !error && (
                      <div className="flex justify-center items-center flex-grow text-muted-foreground text-sm">
                          Results will appear here.
                      </div>
                  )}
              </CardContent>
            </Card>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PredictiveAttendanceDialog() {
  const [open, setOpen] = React.useState(false);
  const [prediction, setPrediction] = React.useState<PredictAttendanceOutput | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const studentId = formData.get('studentId') as string;
    const courseId = formData.get('courseId') as string;
    const attendanceRecords = formData.get('attendanceRecords') as string;
    
    if (!studentId || !courseId || !attendanceRecords) {
      setError("Please fill all required fields.");
      return;
    }

    setIsLoading(true);
    setPrediction(null);
    setError(null);
    
    try {
      const result = await predictAttendance({ studentId, courseId, attendanceRecords });
      setPrediction(result);
    } catch (e) {
      console.error(e);
      setError('Failed to get attendance prediction. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetState = () => {
    setPrediction(null);
    setError(null);
    setIsLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { setOpen(isOpen); if (!isOpen) resetState(); }}>
       <DialogTrigger asChild>
        <Button variant="outline">
          <Sparkles className="mr-2 h-4 w-4" /> Predict Attendance
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Predictive Attendance Analytics</DialogTitle>
          <DialogDescription>
            Provide historical data to predict a student's future attendance and identify risks.
          </DialogDescription>
        </DialogHeader>
        <div className="grid md:grid-cols-2 gap-6 py-4 items-start">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="studentId-pa">Student ID</Label>
              <Input id="studentId-pa" name="studentId" placeholder="e.g., STU123" disabled={isLoading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="courseId-pa">Course ID</Label>
              <Input id="courseId-pa" name="courseId" placeholder="e.g., CS101" disabled={isLoading} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="attendanceRecords-pa">Historical Attendance Records</Label>
              <Textarea id="attendanceRecords-pa" name="attendanceRecords" placeholder='e.g., {"2024-08-01": "Present", "2024-08-03": "Absent"}' disabled={isLoading} />
            </div>
            <div>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin" /> Predicting...</> : 'Predict Attendance'}
              </Button>
            </div>
          </form>
          <Card className="bg-muted/50 h-full flex flex-col min-h-[300px]">
            <CardHeader>
              <CardTitle className="text-base">Prediction Result</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col">
              {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
              {isLoading && <div className="flex justify-center items-center flex-grow"><Loader className="animate-spin" /></div>}
              {prediction && (
                <ScrollArea className="flex-grow">
                  <div className="space-y-4 pr-4">
                    <div>
                      <h4 className="font-semibold">Predicted Rate</h4>
                      <p className="text-2xl font-bold text-primary">{(prediction.predictedAttendanceRate * 100).toFixed(1)}%</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">Risk Factors</h4>
                      <p className="text-muted-foreground text-sm">{prediction.riskFactors}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">Recommendations for Faculty</h4>
                      <p className="text-muted-foreground text-sm">{prediction.recommendations}</p>
                    </div>
                  </div>
                </ScrollArea>
              )}
              {!prediction && !isLoading && !error && (
                <div className="flex justify-center items-center flex-grow text-muted-foreground text-sm">
                  Results will appear here.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


export default function ObePage() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Outcome-Based Education</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Program Outcome (PO) Attainment</CardTitle>
            <CardDescription>Attainment levels for the B.Sc. Computer Science program.</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={poData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}/>
                <Bar dataKey="attainment" fill="hsl(var(--primary))" name="Attainment %" />
              </BarChart>
            </ResponsiveContainer>
             {poData.length === 0 && <p className="text-center text-muted-foreground mt-4">No program outcome data available.</p>}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
            <CardHeader>
                <CardTitle>Learning Style Distribution</CardTitle>
                <CardDescription>Class of 2024</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                        <Pie data={learningStylesData} cx="50%" cy="50%" labelLine={false} outerRadius={100} fill="#8884d8" dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                            {learningStylesData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}/>
                    </PieChart>
                </ResponsiveContainer>
                 {learningStylesData.length === 0 && <p className="text-center text-muted-foreground mt-4">No learning style data available.</p>}
            </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> AI Student Analytics</CardTitle>
            <CardDescription>Generate personalized learning paths and predict student attendance.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4">
             <PersonalizedLearningPathDialog />
             <PredictiveAttendanceDialog />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
