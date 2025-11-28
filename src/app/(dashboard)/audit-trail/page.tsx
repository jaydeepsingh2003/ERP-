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
import { detectAuditAnomaly, DetectAuditAnomalyOutput } from '@/ai/flows/ai-audit-anomaly-detection';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { AuditLog } from '@/lib/types';
import { Badge } from '@/components/ui/badge';

const mockAuditLogs: AuditLog[] = [
  { id: '1', actor: 'admin@campus.edu', action: 'login', target: 'system', timestamp: '2024-07-29 09:01:15', details: 'Successful login from IP 192.168.1.1' },
  { id: '2', actor: 'faculty1@campus.edu', action: 'update_attendance', target: 'CS101', timestamp: '2024-07-29 09:05:23', details: 'Marked 30 students present' },
  { id: '3', actor: 'admissions@campus.edu', action: 'approve_application', target: 'APP-12345', timestamp: '2024-07-29 09:15:02', details: 'Application for John Doe approved' },
  { id: '4', actor: 'admin@campus.edu', action: 'login_fail', target: 'system', timestamp: '2024-07-29 03:00:45', details: 'Failed login attempt from IP 10.0.0.5' },
  { id: '5', actor: 'admin@campus.edu', action: 'login_fail', target: 'system', timestamp: '2024-07-29 03:00:50', details: 'Failed login attempt from IP 10.0.0.5' },
  { id: '6', actor: 'admin@campus.edu', action: 'login_fail', target: 'system', timestamp: '2024-07-29 03:00:55', details: 'Failed login attempt from IP 10.0.0.5' },
  { id: '7', actor: 'admin@campus.edu', action: 'login', target: 'system', timestamp: '2024-07-29 03:01:00', details: 'Successful login from IP 10.0.0.5' },
];

export default function AuditTrailPage() {
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [anomalyResult, setAnomalyResult] = React.useState<DetectAuditAnomalyOutput | null>(null);

    const handleScan = async () => {
        setIsLoading(true);
        setError(null);
        setAnomalyResult(null);

        // A real implementation would filter logs or send specific ones.
        // For this demo, we'll send a subset representing a specific scenario.
        const logsToScan = mockAuditLogs.filter(log => log.actor === 'admin@campus.edu' && log.timestamp.startsWith('2024-07-29 03:'));
        const auditLogsJson = JSON.stringify(logsToScan, null, 2);

        try {
            const result = await detectAuditAnomaly({ auditLogs: auditLogsJson });
            setAnomalyResult(result);
        } catch(e) {
            console.error(e);
            setError("Failed to run anomaly detection. Please try again.");
            // Also show the dialog on error to inform the user
            setAnomalyResult({isAnomalous: false, anomalyScore: 0, explanation: "An error occurred during the scan."});
        } finally {
            setIsLoading(false);
        }
    };

    const closeDialog = () => setAnomalyResult(null);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">User Audit Trail</h1>
        <Button onClick={handleScan} disabled={isLoading}>
            {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Scanning...</> : <><Sparkles className="mr-2 h-4 w-4" /> Scan for Anomalies</>}
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>System Logs</CardTitle>
          <CardDescription>A record of all actions performed within the ERP.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockAuditLogs.map((log) => (
                <TableRow key={log.id} className={log.action.includes('fail') ? 'bg-destructive/10' : ''}>
                  <TableCell>{log.timestamp}</TableCell>
                  <TableCell className="font-medium">{log.actor}</TableCell>
                  <TableCell><Badge variant={log.action.includes('fail') ? 'destructive' : 'secondary'}>{log.action}</Badge></TableCell>
                  <TableCell>{log.target}</TableCell>
                  <TableCell>{log.details}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <AlertDialog open={!!anomalyResult || (isLoading && !anomalyResult)} onOpenChange={(isOpen) => !isOpen && closeDialog()}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                    <ShieldAlert className={anomalyResult?.isAnomalous ? "text-destructive" : "text-green-600"}/>
                     AI Anomaly Detection Report
                </AlertDialogTitle>
                <AlertDialogDescription>
                    {isLoading ? "Scanning logs for suspicious activity..." : "Analysis of recent user activity logs."}
                </AlertDialogDescription>
            </AlertDialogHeader>
            {isLoading && <div className="flex justify-center p-8"><Loader className="animate-spin h-8 w-8 text-primary"/></div>}
            {error && <p className="text-destructive text-sm">{error}</p>}
            {anomalyResult && !isLoading && (
                 <div className="space-y-4">
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm font-semibold">Anomaly Status: <span className={anomalyResult.isAnomalous ? 'text-destructive font-bold' : 'text-green-600 font-bold'}>{anomalyResult.isAnomalous ? 'Anomaly Detected' : 'No Anomalies Found'}</span></p>
                            <p className="text-sm font-semibold mt-2">Anomaly Score: <Badge variant={anomalyResult.anomalyScore > 0.5 ? 'destructive' : 'default'}>{(anomalyResult.anomalyScore * 100).toFixed(0)}</Badge></p>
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
