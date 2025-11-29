'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader, Sparkles, AlertCircle, CheckCircle, PackageSearch, Redo } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { analyzeCurriculum, AnalyzeCurriculumOutput } from '@/ai/flows/ai-curriculum-gap-analysis';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

export default function CurriculumAnalysisPage() {
    const { firestore } = useFirebase();
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = React.useState<AnalyzeCurriculumOutput | null>(null);
    const [selectedProgramId, setSelectedProgramId] = React.useState<string | null>(null);

    const programsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'programs') : null, [firestore]);
    const { data: programs, isLoading: isLoadingPrograms } = useQuery(programsQuery);

    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || !selectedProgramId) return null;
        // Fetch courses for the selected program
        return query(collection(firestore, 'courses'), where('program', '==', programs?.find(p => p.id === selectedProgramId)?.name));
    }, [firestore, selectedProgramId, programs]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const posQuery = useMemoFirebase(() => {
        if (!firestore || !selectedProgramId) return null;
        return collection(firestore, 'programs', selectedProgramId, 'programOutcomes');
    }, [firestore, selectedProgramId]);
    const { data: programOutcomes, isLoading: isLoadingPOs } = useQuery(posQuery);
    
    const handleAnalyze = async () => {
        if (!courses || !programOutcomes) {
            setError("Course or Program Outcome data is not available yet. Please select a program and try again.");
            return;
        }

        setIsLoading(true);
        setError(null);
        setAnalysisResult(null);

        try {
            const result = await analyzeCurriculum({
                programOutcomes: JSON.stringify(programOutcomes, null, 2),
                courses: JSON.stringify(courses, null, 2),
            });
            setAnalysisResult(result);
        } catch (e) {
            console.error(e);
            setError("Failed to run curriculum analysis. Please check the AI flow and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const isLoadingData = isLoadingPrograms || isLoadingCourses || isLoadingPOs;

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Curriculum Gap Analysis</h1>
         <Button onClick={handleAnalyze} disabled={isLoading || isLoadingData || !selectedProgramId}>
            {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : <><Sparkles className="mr-2 h-4 w-4" /> Analyze Curriculum</>}
        </Button>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>AI-Powered Curriculum Analysis</CardTitle>
          <CardDescription>
            Select a program to analyze its curriculum for gaps and overlaps based on Program Outcomes (POs) and Course Learning Outcomes (CLOs).
          </CardDescription>
          <div className="pt-4">
             <Label htmlFor="program-select">Select a Program</Label>
             <Select onValueChange={setSelectedProgramId} value={selectedProgramId || ''} disabled={isLoadingPrograms}>
                <SelectTrigger id="program-select" className="w-full md:w-[320px] mt-2">
                    <SelectValue placeholder={isLoadingPrograms ? "Loading..." : "Select a Program"} />
                </SelectTrigger>
                <SelectContent>
                    {programs?.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
            {error && <Alert variant="destructive"><AlertTitle>Analysis Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

            {!analysisResult && !isLoading && (
                <div className="text-center py-16 text-muted-foreground">
                    <PackageSearch className="mx-auto h-12 w-12" />
                    <p className="mt-4">Analysis results will appear here once you select a program and click "Analyze".</p>
                </div>
            )}
            
            {isLoading && (
                 <div className="flex items-center justify-center py-16">
                    <Loader className="h-10 w-10 animate-spin text-primary" />
                 </div>
            )}

            {analysisResult && (
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Analysis Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{analysisResult.summary}</p>
                        </CardContent>
                    </Card>

                    <div className="grid md:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><AlertCircle className="text-destructive"/> Identified Gaps</CardTitle>
                                <CardDescription>Program Outcomes not sufficiently covered by any course.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {analysisResult.gaps.length === 0 ? (
                                    <p className="text-sm text-green-600 flex items-center gap-2"><CheckCircle size={16}/> No gaps found. All POs are covered.</p>
                                ) : (
                                    <ul className="space-y-3 list-disc pl-5">
                                        {analysisResult.gaps.map((gap, index) => (
                                            <li key={index}>
                                                <span className="font-semibold">{gap.programOutcome}</span>
                                                <p className="text-xs text-muted-foreground">{gap.reason}</p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Redo className="text-yellow-500"/> Identified Overlaps</CardTitle>
                                <CardDescription>Concepts or outcomes taught redundantly across multiple courses.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {analysisResult.overlaps.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">No significant overlaps found.</p>
                                ) : (
                                     <ul className="space-y-3 list-disc pl-5">
                                        {analysisResult.overlaps.map((overlap, index) => (
                                            <li key={index}>
                                                <span className="font-semibold">{overlap.overlappingConcept}</span>
                                                <p className="text-xs text-muted-foreground">Found in: {overlap.courses.join(', ')}</p>
                                                <p className="text-xs mt-1"><strong>Recommendation:</strong> {overlap.recommendation}</p>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}
        </CardContent>
      </Card>
    </>
  );
}
