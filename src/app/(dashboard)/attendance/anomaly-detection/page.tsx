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
import { Loader, ShieldAlert, Sparkles } from 'lucide-react';
import { detectAttendanceAnomaly, DetectAttendanceAnomalyOutput } from '@/ai/flows/ai-attendance-anomaly-detection';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection }from 'firebase/firestore';
import { format } from 'date-fns';

export default function AttendanceAnomalyPage() {
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [anomalyResult, setAnomalyResult] = React.useState<DetectAttendanceAnomalyOutput | null>(null);
    
    const { firestore } = useFirebase();
    const attendanceQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'attendance');
    }, [firestore]);

    const { data: attendanceData, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);


    const handleScan = async () => {
        setIsLoading(true);
        setError(null);
        setAnomalyResult(null);

        if (!attendanceData || attendanceData.length === 0) {
            setError("No attendance data available to scan.");
            setIsLoading(false);
            setAnomalyResult({isAnomalous: false, anomalyScore: 0, explanation: "There is no attendance data to analyze."});
            return;
        }

        // Re-format data slightly for better analysis
        const dataForAnalsysis = attendanceData.map(log => ({
            ...log,
            date: log.date?.toDate ? format(log.date.toDate(), 'yyyy-MM-dd') : 'unknown',
        }));

        const attendanceLogsJson = JSON.stringify(dataForAnalsysis, null, 2);

        try {
            const result = await detectAttendanceAnomaly({ attendanceLogs: attendanceLogsJson });
            setAnomalyResult(result);
        } catch(e) {
            console.error(e);
            setError("Failed to run anomaly detection. Please try again.");
            setAnomalyResult({isAnomalous: false, anomalyScore: 0, explanation: "An error occurred during the scan."});
        } finally {
            setIsLoading(false);
        }
    };

    const closeDialog = () => setAnomalyResult(null);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Attendance Anomaly Detection</h1>
        <Button onClick={handleScan} disabled={isLoading || isLoadingAttendance}>
            {isLoading || isLoadingAttendance ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Scanning...</> : <><Sparkles className="mr-2 h-4 w-4" /> Scan for Anomalies</>}
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent Attendance Sessions</CardTitle>
          <CardDescription>A record of all recent attendance marking sessions.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Course Ref</TableHead>
                <TableHead>Faculty Ref</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingAttendance ? (
                 <TableRow>
                    <TableCell colSpan={3} className="text-center h-24">
                        <Loader className="mx-auto animate-spin" />
                    </TableCell>
                </TableRow>
              ) : !attendanceData || attendanceData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center">
                    No attendance logs found.
                  </TableCell>
                </TableRow>
              ) : (
                attendanceData.slice(0,10).map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{log.date?.toDate ? format(log.date.toDate(), 'PPP') : 'N/A'}</TableCell>
                    <TableCell className="font-medium">{log.courseRef.substring(0,10)}...</TableCell>
                    <TableCell>{log.facultyRef.substring(0,10)}...</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <AlertDialog open={!!anomalyResult} onOpenChange={(isOpen) => !isOpen && closeDialog()}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                    <ShieldAlert className={anomalyResult?.isAnomalous ? "text-destructive" : "text-green-600"}/>
                     AI Anomaly Detection Report
                </AlertDialogTitle>
                <AlertDialogDescription>
                    Analysis of recent attendance logs.
                </AlertDialogDescription>
            </AlertDialogHeader>
            {isLoading && <div className="flex justify-center p-8"><Loader className="animate-spin h-8 w-8 text-primary"/></div>}
            {error && !isLoading && <p className="text-destructive text-sm">{error}</p>}
            {anomalyResult && !isLoading && (
                 <div className="space-y-4">
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm font-semibold">Anomaly Status: <span className={anomalyResult.isAnomalous ? 'text-destructive font-bold' : 'text-green-600 font-bold'}>{anomalyResult.isAnomalous ? 'Anomaly Detected' : 'No Anomalies Found'}</span></p>
                            <div className="text-sm font-semibold mt-2">Anomaly Score: <Badge variant={anomalyResult.anomalyScore > 0.5 ? 'destructive' : 'default'}>{(anomalyResult.anomalyScore * 100).toFixed(0)}</Badge></div>
                        </CardContent>
                    </Card>
                    <Card>
                         <CardHeader><CardTitle className="text-base">Explanation</CardTitle></CardHeader>
                         <CardContent>
                            <p className="text-sm text-muted-foreground">{anomalyResult.explanation}</p>
                         </CardContent>
                    </Card>
                </div>
            )}
            <AlertDialogFooter>
                <AlertDialogAction onClick={closeDialog}>Close</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
