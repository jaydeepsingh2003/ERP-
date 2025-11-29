'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader, Sparkles, AlertCircle, CheckCircle, PackageSearch } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { analyzeCurriculum, AnalyzeCurriculumOutput } from '@/ai/flows/ai-curriculum-gap-analysis';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const programOutcomes = [
    { code: "PO1", text: "Engineering knowledge" },
    { code: "PO2", text: "Problem analysis" },
    { code: "PO3", text: "Design/development of solutions" },
    { code: "PO4", text: "Conduct investigations of complex problems" },
    { code: "PO5", text: "Modern tool usage" },
];

export default function CurriculumAnalysisPage() {
    const { firestore } = useFirebase();
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [analysisResult, setAnalysisResult] = React.useState<AnalyzeCurriculumOutput | null>(null);

    const coursesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'courses') : null, [firestore]);
    const { data: courses, isLoading: isLoadingCourses } = useQuery(coursesQuery);
    
    const handleAnalyze = async () => {
        if (!courses) {
            setError("Course data is not available yet. Please try again in a moment.");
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

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Curriculum Gap Analysis</h1>
         <Button onClick={handleAnalyze} disabled={isLoading || isLoadingCourses}>
            {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : <><Sparkles className="mr-2 h-4 w-4" /> Analyze Curriculum</>}
        </Button>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>AI-Powered Curriculum Analysis</CardTitle>
          <CardDescription>
            Click the button to analyze the current curriculum for gaps and overlaps based on Program Outcomes (POs) and Course Learning Outcomes (CLOs).
          </CardDescription>
        </CardHeader>
        <CardContent>
            {error && <Alert variant="destructive"><AlertTitle>Analysis Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

            {!analysisResult && !isLoading && (
                <div className="text-center py-16 text-muted-foreground">
                    <PackageSearch className="mx-auto h-12 w-12" />
                    <p className="mt-4">Analysis results will appear here.</p>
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
                                <CardTitle className="flex items-center gap-2"><CheckCircle className="text-yellow-500"/> Identified Overlaps</CardTitle>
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
