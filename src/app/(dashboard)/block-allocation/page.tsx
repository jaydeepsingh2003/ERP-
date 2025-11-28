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
import { Loader, Sparkles } from 'lucide-react';
import { adjustSchedule, AdjustScheduleOutput } from '@/ai/flows/ai-dynamic-schedule-adjustment';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const schedule = [
  { time: '09:00 - 10:00', mon: 'CS101 (A-101)', tue: '', wed: 'CS101 (A-101)', thu: '', fri: 'CS101 (A-101)' },
  { time: '10:00 - 11:00', mon: 'MA202 (B-203)', tue: 'EE100 (C-105)', wed: 'MA202 (B-203)', thu: 'EE100 (C-105)', fri: 'MA202 (B-203)' },
  { time: '11:00 - 12:00', mon: '', tue: 'PH105 (A-102)', wed: '', thu: 'PH105 (A-102)', fri: '' },
  { time: '12:00 - 01:00', mon: 'LUNCH', tue: 'LUNCH', wed: 'LUNCH', thu: 'LUNCH', fri: 'LUNCH' },
  { time: '01:00 - 02:00', mon: 'CS_LAB (Lab-3)', tue: '', wed: 'CS_LAB (Lab-3)', thu: '', fri: 'CS_LAB (Lab-3)' },
];

export default function BlockAllocationPage() {
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [aiResult, setAiResult] = React.useState<AdjustScheduleOutput | null>(null);
    
    const currentScheduleJson = JSON.stringify(schedule, null, 2);
    
    const handleAdjustSchedule = async () => {
        setIsLoading(true);
        setError(null);
        setAiResult(null);

        const input = {
            currentSchedule: currentScheduleJson,
            resourceAvailability: JSON.stringify({ "A-102": "Unavailable on Thu 11:00-12:00 due to maintenance" }),
            studentFeedback: JSON.stringify({ "CS101": "Feedback suggests class is too early." })
        };

        try {
            const result = await adjustSchedule(input);
            setAiResult(result);
        } catch(e) {
            console.error(e);
            setError("Failed to get schedule adjustment from AI. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Block Allocation</h1>
        <Button onClick={() => setIsDialogOpen(true)}><Sparkles className="mr-2 h-4 w-4" /> Dynamically Adjust</Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Weekly Class Schedule</CardTitle>
          <CardDescription>Overview of room and class allocations for the current week.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Time</TableHead>
                <TableHead>Monday</TableHead>
                <TableHead>Tuesday</TableHead>
                <TableHead>Wednesday</TableHead>
                <TableHead>Thursday</TableHead>
                <TableHead>Friday</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedule.map((row) => (
                <TableRow key={row.time}>
                  <TableCell className="font-medium">{row.time}</TableCell>
                  <TableCell>{row.mon}</TableCell>
                  <TableCell>{row.tue}</TableCell>
                  <TableCell>{row.wed}</TableCell>
                  <TableCell>{row.thu}</TableCell>
                  <TableCell>{row.fri}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
                <DialogTitle>AI Dynamic Schedule Adjustment</DialogTitle>
                <DialogDescription>
                    Adjust schedules based on real-time resource availability and student feedback.
                </DialogDescription>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-4 py-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Current Data</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-xs">
                        <div>
                            <h4 className="font-semibold mb-1">Current Schedule</h4>
                            <Textarea readOnly defaultValue={currentScheduleJson} className="h-32 font-mono" />
                        </div>
                        <div>
                            <h4 className="font-semibold mb-1">Resource Availability</h4>
                            <Textarea readOnly defaultValue={'{\n  "A-102": "Unavailable on Thu 11:00-12:00 due to maintenance"\n}'} className="h-20 font-mono" />
                        </div>
                        <div>
                            <h4 className="font-semibold mb-1">Student Feedback</h4>
                            <Textarea readOnly defaultValue={'{\n  "CS101": "Feedback suggests class is too early."\n}'} className="h-20 font-mono" />
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="text-primary"/> AI Suggestions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleAdjustSchedule} disabled={isLoading} className="mb-4 w-full">
                            {isLoading ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Analyzing...</> : "Generate Adjusted Schedule"}
                        </Button>
                        {error && <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                        {aiResult && (
                            <div className="space-y-4 text-xs">
                                <div>
                                    <h4 className="font-semibold mb-1">Adjusted Schedule</h4>
                                    <Textarea readOnly value={aiResult.adjustedSchedule} className="h-32 font-mono"/>
                                </div>
                                 <div>
                                    <h4 className="font-semibold mb-1">Reasoning</h4>
                                    <p className="text-muted-foreground bg-muted p-2 rounded-md">{aiResult.reasoning}</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
            <DialogFooter>
                <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Close</Button>
                <Button disabled={!aiResult}>Apply Adjustments</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
