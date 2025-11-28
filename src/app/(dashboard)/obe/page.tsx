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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const poData = [
  { name: 'PO1', attainment: 85 },
  { name: 'PO2', attainment: 92 },
  { name: 'PO3', attainment: 78 },
  { name: 'PO4', attainment: 88 },
  { name: 'PO5', attainment: 95 },
  { name: 'PO6', attainment: 72 },
];

const learningStylesData = [
    { name: 'Visual', value: 400 },
    { name: 'Auditory', value: 300 },
    { name: 'Kinesthetic', value: 300 },
    { name: 'Reading/Writing', value: 200 },
];
const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

export default function ObePage() {
  const [learningPath, setLearningPath] = React.useState<PersonalizedLearningPathOutput | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const studentId = formData.get('studentId') as string;
    const performanceData = formData.get('performanceData') as string;
    const learningStyle = formData.get('learningStyle') as string;

    if (!studentId || !performanceData || !learningStyle) {
      setError("Please fill all fields.");
      return;
    }
    
    setIsLoading(true);
    setLearningPath(null);
    setError(null);
    
    try {
      const result = await getPersonalizedLearningPath({ studentId, performanceData, learningStyle });
      setLearningPath(result);
    } catch (e) {
      console.error(e);
      setError('Failed to generate learning path. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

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
            </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sparkles className="text-primary"/> AI Personalized Learning Paths</CardTitle>
            <CardDescription>Generate a custom learning path for a student based on their performance and learning style.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid md:grid-cols-3 gap-4 mb-4">
              <div className="space-y-2">
                <Label htmlFor="studentId">Student ID</Label>
                <Input id="studentId" name="studentId" placeholder="e.g., CS101" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="performanceData">Performance Data</Label>
                <Input id="performanceData" name="performanceData" placeholder="e.g., Low in Math, High in Arts" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="learningStyle">Learning Style</Label>
                <Select name="learningStyle">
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
              <div className="md:col-span-3">
                 <Button type="submit" disabled={isLoading}>
                    {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin" /> Generating...</> : 'Generate Path'}
                 </Button>
              </div>
            </form>

            {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
            
            {learningPath && (
                <Card className="bg-muted/50">
                    <CardHeader>
                        <CardTitle>Recommended Path</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <h4 className="font-semibold">Path Description</h4>
                            <p className="text-muted-foreground">{learningPath.recommendedPath}</p>
                        </div>
                         <div>
                            <h4 className="font-semibold">Reasoning</h4>
                            <p className="text-muted-foreground">{learningPath.reasoning}</p>
                        </div>
                    </CardContent>
                </Card>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
