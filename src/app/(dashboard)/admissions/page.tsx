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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Application } from '@/lib/types';
import { reviewApplication, ReviewApplicationOutput } from '@/ai/flows/ai-application-review';
import { Loader, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useFirebase, useQuery, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { format } from 'date-fns';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  submitted: 'secondary',
  in_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};


function ApplicationRow({ application }: { application: any }) {
    const { firestore } = useFirebase();
    const [selectedApp, setSelectedApp] = React.useState<any | null>(null);
    const [aiReview, setAiReview] = React.useState<ReviewApplicationOutput | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !application.studentRef) return null;
        return doc(firestore, 'users', application.studentRef);
    }, [firestore, application.studentRef]);

    const { data: userData, isLoading: isUserLoading } = useDoc(userDocRef);

    const handleReview = async (app: any) => {
        setSelectedApp(app);
        setAiReview(null);
        setError(null);
        setIsLoading(true);
        try {
            const applicationText = `
                Program: ${app.formData.program}
                Personal Statement: ${app.formData.statement}
                Previous Education: ${app.formData.previousEducation}
                Date of Birth: ${app.formData.dateOfBirth}
            `;
            const result = await reviewApplication({ applicationText });
            setAiReview(result);
        } catch (e) {
            console.error(e);
            setError('Failed to get AI review. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <TableRow>
                <TableCell className="font-medium">
                    {isUserLoading ? <Loader className="animate-spin h-4 w-4" /> : (userData?.displayName || 'Unknown User')}
                </TableCell>
                <TableCell>{application.formData.program}</TableCell>
                <TableCell>
                    {application.submittedAt?.toDate ? format(application.submittedAt.toDate(), 'PPP') : 'N/A'}
                </TableCell>
                <TableCell>
                    <Badge variant={statusVariant[application.status]}>{application.status.charAt(0).toUpperCase() + application.status.slice(1).replace('_', ' ')}</Badge>
                </TableCell>
                <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => handleReview(application)}>
                        Review
                    </Button>
                </TableCell>
            </TableRow>

            <Dialog open={!!selectedApp} onOpenChange={(isOpen) => !isOpen && setSelectedApp(null)}>
                <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Application Review: {userData?.displayName}</DialogTitle>
                    <DialogDescription>
                    AI-powered analysis and scoring for the student application.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Applicant Details</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-2">
                        <p><strong>Course:</strong> {selectedApp?.formData.program}</p>
                        <p><strong>Email:</strong> {userData?.email}</p>
                        <p><strong>Submitted:</strong> {selectedApp?.submittedAt?.toDate ? format(selectedApp.submittedAt.toDate(), 'PPP') : 'N/A'}</p>
                        <p><strong>Personal Statement:</strong> "{selectedApp?.formData.statement}"</p>
                    </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="text-primary" /> AI Analysis</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isLoading && <div className="flex items-center justify-center p-8"><Loader className="animate-spin" /></div>}
                            {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                            {aiReview && (
                                <div className="space-y-4 text-sm">
                                    <div className="flex justify-between items-center">
                                        <span className="font-semibold">Overall Score:</span>
                                        <Badge variant="default" className="text-lg">{aiReview.overallScore}/100</Badge>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold mb-1">Strengths</h4>
                                        <p className="text-muted-foreground">{aiReview.strengths}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold mb-1">Weaknesses</h4>
                                        <p className="text-muted-foreground">{aiReview.weaknesses}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold mb-1">Anomalies Detected</h4>
                                        <p className="text-muted-foreground">{aiReview.anomalies}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold mb-1">Fraud Risk Assessment</h4>
                                        <p className="text-muted-foreground">{aiReview.fraudRisk}</p>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={() => setSelectedApp(null)}>Close</Button>
                    <Button>Approve</Button>
                </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

export default function AdmissionsPage() {
  const { firestore } = useFirebase();

  const applicationsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'applications');
  }, [firestore]);

  const { data: applications, isLoading: isLoadingApplications } = useQuery(applicationsQuery);

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Admissions Management</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Student Applications</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Applicant Name</TableHead>
                <TableHead>Program</TableHead>
                <TableHead>Date Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingApplications ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !applications || applications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    No applications found.
                  </TableCell>
                </TableRow>
              ) : (
                applications.map((app) => (
                  <ApplicationRow key={app.id} application={app} />
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
