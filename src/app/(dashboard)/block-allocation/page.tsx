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
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

const statusVariant: { [key: string]: 'default' | 'secondary' | 'destructive' | 'outline' } = {
  draft: 'secondary',
  published: 'default',
  archived: 'outline',
};

export default function BlockAllocationPage() {
    const [isDialogOpen, setIsDialogOpen] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [aiResult, setAiResult] = React.useState<AdjustScheduleOutput | null>(null);

    const { firestore } = useFirebase();

    const blocksQuery = useMemoFirebase(() => firestore ? collection(firestore, 'blocks') : null, [firestore]);
    const { data: blocks, isLoading: isLoadingBlocks } = useQuery(blocksQuery);

    const roomsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'rooms') : null, [firestore]);
    const { data: rooms, isLoading: isLoadingRooms } = useQuery(roomsQuery);
    
    const handleAdjustSchedule = async () => {
        setIsLoading(true);
        setError(null);
        setAiResult(null);

        const input = {
            currentSchedule: JSON.stringify(blocks, null, 2),
            resourceAvailability: JSON.stringify(rooms, null, 2),
            studentFeedback: JSON.stringify({ "CS101": "Feedback suggests class is too early." }) // Placeholder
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
        <Button onClick={() => setIsDialogOpen(true)} disabled={isLoadingBlocks}><Sparkles className="mr-2 h-4 w-4" /> Dynamically Adjust</Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Scheduling Blocks</CardTitle>
          <CardDescription>Overview of all regular class and exam scheduling blocks.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Block Type</TableHead>
                <TableHead>Date Range</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rooms Assigned</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingBlocks ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center h-24">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !blocks || blocks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center">
                    No scheduling blocks have been created.
                  </TableCell>
                </TableRow>
              ) : (
                blocks.map((block) => (
                  <TableRow key={block.id}>
                    <TableCell className="font-medium capitalize">{block.type}</TableCell>
                    <TableCell>
                        {block.dateRange?.start?.toDate ? format(block.dateRange.start.toDate(), 'PPP') : 'N/A'} - {block.dateRange?.end?.toDate ? format(block.dateRange.end.toDate(), 'PPP') : 'N/A'}
                    </TableCell>
                    <TableCell>
                        <Badge variant={statusVariant[block.status] || 'secondary'} className="capitalize">{block.status}</Badge>
                    </TableCell>
                    <TableCell>
                        {block.roomAssignments ? Object.keys(block.roomAssignments).length : 0}
                    </TableCell>
                  </TableRow>
                ))
              )}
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
                            <h4 className="font-semibold mb-1">Current Blocks</h4>
                            <Textarea readOnly value={JSON.stringify(blocks || [], null, 2)} className="h-32 font-mono" />
                        </div>
                        <div>
                            <h4 className="font-semibold mb-1">Room Data</h4>
                            <Textarea readOnly value={JSON.stringify(rooms || [], null, 2)} className="h-20 font-mono" />
                        </div>
                        <div>
                            <h4 className="font-semibold mb-1">Student Feedback (Placeholder)</h4>
                            <Textarea readOnly defaultValue={'{\n  "CS101": "Feedback suggests class is too early."\n}'} className="h-20 font-mono" />
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="text-primary"/> AI Suggestions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleAdjustSchedule} disabled={isLoading || isLoadingBlocks || isLoadingRooms} className="mb-4 w-full">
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
