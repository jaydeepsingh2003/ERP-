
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
import { useFirebase, useQuery, useDoc, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, doc, updateDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { nanoid } from 'nanoid';
import { sendWelcomeSms } from '@/lib/sms-service';
import { createUserWithEmailAndPassword } from 'firebase/auth';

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
    const { firestore, auth } = useFirebase();
    const { toast } = useToast();
    const [selectedApp, setSelectedApp] = React.useState<any | null>(null);
    const [aiReview, setAiReview] = React.useState<ReviewApplicationOutput | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const [isUpdating, setIsUpdating] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // Since studentRef is null for new applications, we can't look up user data.
    // We will use the name from the form data.
    const applicantName = application.formData?.fullName || 'Unknown Applicant';
    const applicantEmail = application.formData?.email || 'No Email';


    const handleReview = async (app: any) => {
        setSelectedApp(app);
        setAiReview(null);
        setError(null);
        setIsLoading(true);
        try {
            const applicationText = JSON.stringify(app.formData, null, 2);
            const result = await reviewApplication({ applicationText });
            setAiReview(result);
        } catch (e) {
            console.error(e);
            setError('Failed to get AI review. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async () => {
        if (!selectedApp || !auth || !firestore) return;

        setIsUpdating(true);
        
        try {
            // Check if user already exists for this application
            if (selectedApp.studentRef) {
                // User exists, just update statuses
                const appRef = doc(firestore, 'applications', selectedApp.id);
                await updateDoc(appRef, {
                    status: 'approved',
                    updatedAt: serverTimestamp(),
                });

                const studentProfileRef = doc(firestore, 'students', selectedApp.studentRef);
                await updateDoc(studentProfileRef, {
                    admissionStatus: 'admitted',
                    updatedAt: serverTimestamp(),
                });

                toast({
                    title: 'Application Re-Approved',
                    description: `${selectedApp.formData.fullName}'s status has been updated to approved.`,
                });

            } else {
                // User does not exist, proceed with full creation flow
                const applicantEmail = selectedApp.formData.email;
                const applicantName = selectedApp.formData.fullName;
                const applicantPhone = selectedApp.formData.mobileNumber;
                const password = applicantPhone; // Use phone number as password

                if (!password) {
                    toast({
                        variant: 'destructive',
                        title: 'Approval Failed',
                        description: 'Applicant phone number is missing and is required for the password.',
                    });
                    setIsUpdating(false);
                    return;
                }

                // 1. Create the user in Firebase Authentication
                const userCredential = await createUserWithEmailAndPassword(auth, applicantEmail, password);
                const newUserId = userCredential.user.uid;

                // 2. Create User Document in Firestore
                const userRef = doc(firestore, 'users', newUserId);
                const newUser = {
                    uid: newUserId,
                    role: 'student',
                    email: applicantEmail,
                    displayName: applicantName,
                    phone: selectedApp.formData.mobileNumber,
                    photoURL: '',
                    profileCompleted: false,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                await setDoc(userRef, newUser);

                // 3. Create Student Profile Document
                const studentProfileRef = doc(firestore, 'students', newUserId);
                const newStudentProfile = {
                    userId: newUserId,
                    admissionStatus: 'admitted',
                    program: selectedApp.formData.program,
                    batch: new Date().getFullYear().toString(),
                    documents: {},
                    personalInfo: {
                        dateOfBirth: selectedApp.formData.dateOfBirth,
                        address: selectedApp.formData.permanentAddress,
                        guardianName: selectedApp.formData.fatherName,
                        gender: selectedApp.formData.gender,
                    },
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                await setDoc(studentProfileRef, newStudentProfile);

                // 4. Update Application Status and link studentRef
                const appRef = doc(firestore, 'applications', selectedApp.id);
                await updateDoc(appRef, {
                    status: 'approved',
                    studentRef: newUserId, // Link the user to the application
                    updatedAt: serverTimestamp(),
                });

                // 5. Send welcome SMS with login details
                await sendWelcomeSms({
                    to: applicantPhone,
                    name: applicantName,
                    username: applicantEmail,
                    password: password,
                });

                toast({
                    title: 'Application Approved & User Created',
                    description: `${applicantName} is now an admitted student. A welcome SMS has been sent.`,
                });
            }
            setSelectedApp(null);
        } catch (e: any) {
            console.error("Error during approval process:", e);
            if (e.code === 'auth/email-already-in-use') {
                 toast({
                    variant: 'destructive',
                    title: 'User Exists',
                    description: 'A user with this email address already exists but is not linked to this application. Please check records.',
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Approval Failed',
                    description: e.message || 'Could not approve the application or create the user.',
                });
            }
            errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'users or students', operation: 'create', requestResourceData: { email: selectedApp.formData.email } }));
        } finally {
            setIsUpdating(false);
        }
    };


    const handleUpdateStatus = async (status: 'rejected' | 'in_review') => {
        if (!selectedApp) return;

        setIsUpdating(true);
        const appRef = doc(firestore, 'applications', selectedApp.id);
        try {
            await updateDoc(appRef, {
                status: status,
                updatedAt: serverTimestamp(),
            });

            // If the application has a linked user, update their student profile status as well
            if (selectedApp.studentRef) {
                const studentProfileRef = doc(firestore, 'students', selectedApp.studentRef);
                await updateDoc(studentProfileRef, {
                    admissionStatus: status, // Mirror the status
                    updatedAt: serverTimestamp(),
                });
            }

            toast({
                title: 'Status Updated',
                description: `Application has been moved to ${status}.`,
            });
            setSelectedApp(null); // Close dialog on success
        } catch (error) {
            console.error("Error updating status:", error);
            const permissionError = new FirestorePermissionError({
                path: appRef.path,
                operation: 'update',
                requestResourceData: { status },
            });
            errorEmitter.emit('permission-error', permissionError);
        } finally {
            setIsUpdating(false);
        }
    }


    return (
        <>
            <TableRow>
                <TableCell className="font-medium">
                    {applicantName}
                </TableCell>
                <TableCell className="hidden md:table-cell">{application.formData.program}</TableCell>
                <TableCell className="hidden sm:table-cell">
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
                <DialogContent className="sm:max-w-4xl w-full max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>Application Review: {selectedApp?.formData.fullName}</DialogTitle>
                    <DialogDescription>
                        AI-powered analysis for the application. Review and take action below.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid md:grid-cols-2 gap-4 py-4 max-h-[70vh] overflow-y-auto">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Applicant Details</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <ScrollArea className="h-[45vh]">
                             <div className="text-sm space-y-3 pr-4">
                                <p><strong>Program:</strong> {selectedApp?.formData.program}</p>
                                <p><strong>Email:</strong> {selectedApp?.formData.email}</p>
                                <p><strong>Mobile:</strong> {selectedApp?.formData.mobileNumber}</p>
                                <p><strong>Submitted:</strong> {selectedApp?.submittedAt?.toDate ? format(selectedApp.submittedAt.toDate(), 'PPP') : 'N/A'}</p>
                                <p><strong>DOB:</strong> {selectedApp?.formData.dateOfBirth}</p>
                                <p><strong>Gender:</strong> {selectedApp?.formData.gender}</p>
                                <p><strong>Address:</strong> {selectedApp?.formData.permanentAddress}</p>
                                <p><strong>Father's Name:</strong> {selectedApp?.formData.fatherName}</p>
                                <p><strong>10th %:</strong> {selectedApp?.formData.marks10}</p>
                                <p><strong>12th %:</strong> {selectedApp?.formData.marks12}</p>
                                <p><strong>PCM %:</strong> {selectedApp?.formData.pcmPercentage}</p>
                                <p><strong>Entrance Exam:</strong> {selectedApp?.formData.entranceExamName}</p>
                                <p><strong>Exam Rank:</strong> {selectedApp?.formData.entranceExamRank}</p>
                            </div>
                           </ScrollArea>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="text-primary" /> AI Analysis</CardTitle>
                        </CardHeader>
                         <CardContent>
                            <ScrollArea className="h-[45vh]">
                                {isLoading && <div className="flex items-center justify-center p-8"><Loader className="animate-spin" /></div>}
                                {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                                {aiReview && (
                                    <div className="space-y-3 text-sm pr-4">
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
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </div>
                <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between w-full pt-4">
                     <Button variant="outline" onClick={() => setSelectedApp(null)} disabled={isUpdating}>Close</Button>
                     <div className="flex justify-end gap-2">
                         <Button variant="secondary" onClick={() => handleUpdateStatus('in_review')} disabled={isUpdating}><FilePenLine className="mr-2 h-4 w-4"/> In Review</Button>
                         <Button variant="destructive" onClick={() => handleUpdateStatus('rejected')} disabled={isUpdating}><ThumbsDown className="mr-2 h-4 w-4"/> Reject</Button>
                         <Button onClick={handleApprove} disabled={isUpdating}><ThumbsUp className="mr-2 h-4 w-4"/> Approve & Create User</Button>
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
                <TableHead className="hidden md:table-cell">Program</TableHead>
                <TableHead className="hidden sm:table-cell">Date Submitted</TableHead>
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
