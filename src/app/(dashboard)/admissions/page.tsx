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

const mockApplications: Application[] = [
  { id: '1', name: 'John Doe', email: 'john.d@example.com', course: 'Computer Science', status: 'Pending', date: '2024-05-15', applicationText: 'I am a passionate student eager to learn computer science...' },
  { id: '2', name: 'Jane Smith', email: 'jane.s@example.com', course: 'Business Administration', status: 'Reviewed', date: '2024-05-14', applicationText: 'My goal is to become a leader in the business world...'},
  { id: '3', name: 'Alice Johnson', email: 'alice.j@example.com', course: 'Psychology', status: 'Approved', date: '2024-05-12', applicationText: 'I am fascinated by the human mind and wish to pursue research...' },
  { id: '4', name: 'Bob Williams', email: 'bob.w@example.com', course: 'Mechanical Engineering', status: 'Rejected', date: '2024-05-11', applicationText: 'Building things has been my passion since I was a child...' },
];

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  Pending: 'secondary',
  Reviewed: 'outline',
  Approved: 'default',
  Rejected: 'destructive',
};

export default function AdmissionsPage() {
  const [selectedApp, setSelectedApp] = React.useState<Application | null>(null);
  const [aiReview, setAiReview] = React.useState<ReviewApplicationOutput | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleReview = async (app: Application) => {
    setSelectedApp(app);
    setAiReview(null);
    setError(null);
    setIsLoading(true);
    try {
      const result = await reviewApplication({ applicationText: app.applicationText });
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
                <TableHead>Course</TableHead>
                <TableHead>Date Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockApplications.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium">{app.name}</TableCell>
                  <TableCell>{app.course}</TableCell>
                  <TableCell>{app.date}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[app.status]}>{app.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => handleReview(app)}>
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!selectedApp} onOpenChange={(isOpen) => !isOpen && setSelectedApp(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Application Review: {selectedApp?.name}</DialogTitle>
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
                <p><strong>Course:</strong> {selectedApp?.course}</p>
                <p><strong>Email:</strong> {selectedApp?.email}</p>
                <p><strong>Submitted:</strong> {selectedApp?.date}</p>
                <p><strong>Application Text:</strong> "{selectedApp?.applicationText}"</p>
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
