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
import { Loader, Sparkles, ThumbsUp, ThumbsDown, FilePenLine } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useFirebase, useQuery, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  submitted: 'secondary',
  in_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

const fraudRiskVariant: { [key: string]: 'default' | 'destructive' | 'outline' } = {
    "Low": 'default',
    "Medium": 'outline',
    "High": 'destructive'
};


function ApplicationRow({ application }: { application: any }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [selectedApp, setSelectedApp] = React.useState<any | null>(null);
    const [aiReview, setAiReview] = React.useState<ReviewApplicationOutput | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const [isUpdating, setIsUpdating] = React.useState(false);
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

    const handleUpdateStatus = async (status: 'approved' | 'rejected' | 'in_review') => {
        if (!selectedApp) return;

        setIsUpdating(true);
        try {
            const appRef = doc(firestore, 'applications', selectedApp.id);
            await updateDoc(appRef, {
                status: status,
                updatedAt: serverTimestamp(),
            });
            toast({
                title: 'Status Updated',
                description: `Application has been ${status}.`,
            });
            setSelectedApp(null); // Close dialog on success
        } catch (error) {
            console.error("Error updating status:", error);
            toast({
                variant: 'destructive',
                title: 'Update Failed',
                description: 'Could not update the application status.',
            });
        } finally {
            setIsUpdating(false);
        }
    }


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
                <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Application Review: {userData?.displayName}</DialogTitle>
                    <DialogDescription>
                        AI-powered analysis for the application. Review and take action below.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] pr-6">
                    <div className="grid md:grid-cols-2 gap-4 py-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Applicant Details</CardTitle>
                            </CardHeader>
                            <CardContent className="text-sm space-y-2">
                                <p><strong>Course:</strong> {selectedApp?.formData.program}</p>
                                <p><strong>Email:</strong> {userData?.email}</p>
                                <p><strong>Submitted:</strong> {selectedApp?.submittedAt?.toDate ? format(selectedApp.submittedAt.toDate(), 'PPP') : 'N/A'}</p>
                                <p><strong>Statement:</strong> "{selectedApp?.formData.statement}"</p>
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
                                    <div className="space-y-3 text-sm">
                                        <div className="flex justify-between items-center">
                                            <span className="font-semibold">Overall Score:</span>
                                            <Badge className="text-base">{aiReview.overallScore}/100</Badge>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-1">Strengths</h4>
                                            <p className="text-xs text-muted-foreground">{aiReview.strengths}</p>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-1">Weaknesses</h4>
                                            <p className="text-xs text-muted-foreground">{aiReview.weaknesses}</p>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-1">Anomalies</h4>
                                            <p className="text-xs text-muted-foreground">{aiReview.anomalies}</p>
                                        </div>
                                         <div>
                                            <h4 className="font-semibold mb-1">Fraud Risk</h4>
                                            <Badge variant={fraudRiskVariant[aiReview.fraudRisk as keyof typeof fraudRiskVariant] || 'default'}>{aiReview.fraudRisk}</Badge>
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </ScrollArea>
                <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between w-full pt-4">
                     <Button variant="outline" onClick={() => setSelectedApp(null)} disabled={isUpdating}>Close</Button>
                     <div className="flex justify-end gap-2">
                         <Button variant="secondary" onClick={() => handleUpdateStatus('in_review')} disabled={isUpdating}><FilePenLine className="mr-2 h-4 w-4"/> In Review</Button>
                         <Button variant="destructive" onClick={() => handleUpdateStatus('rejected')} disabled={isUpdating}><ThumbsDown className="mr-2 h-4 w-4"/> Reject</Button>
                         <Button onClick={() => handleUpdateStatus('approved')} disabled={isUpdating}><ThumbsUp className="mr-2 h-4 w-4"/> Approve</Button>
                     </div>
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
