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
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const classSchedule = [
  { time: '09:00 - 10:00', mon: 'CS101 (A-101)', tue: '', wed: 'CS101 (A-101)', thu: '', fri: 'CS101 (Lab)' },
  { time: '10:00 - 11:00', mon: 'MA202 (B-203)', tue: 'HU101 (C-102)', wed: 'MA202 (B-203)', thu: 'HU101 (C-102)', fri: '' },
  { time: '11:00 - 12:00', mon: '', tue: 'PH105 (A-101)', wed: '', thu: 'PH105 (A-101)', fri: 'MA202 (B-203)' },
  { time: '12:00 - 01:00', mon: 'Lunch', tue: 'Lunch', wed: 'Lunch', thu: 'Lunch', fri: 'Lunch' },
  { time: '01:00 - 02:00', mon: 'PH105 (Lab)', tue: '', wed: 'EE101 (D-301)', thu: '', fri: 'EE101 (D-301)' },
  { time: '02:00 - 03:00', mon: 'PH105 (Lab)', tue: 'EE101 (D-301)', wed: '', thu: 'CS101 (A-101)', fri: '' },
];

const examSchedule = [
    { date: '2024-09-16', time: '10:00 - 01:00', course: 'CS101 - Intro to Programming', room: 'A-101, A-102' },
    { date: '2024-09-18', time: '10:00 - 01:00', course: 'MA202 - Linear Algebra', room: 'B-203, B-204' },
    { date: '2024-09-20', time: '10:00 - 01:00', course: 'PH105 - Classical Mechanics', room: 'A-101, A-102' },
]

export default function StudentSchedulePage() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My Schedule</h1>
      </div>

      <Tabs defaultValue="class">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="class">Class Schedule</TabsTrigger>
          <TabsTrigger value="exam">Exam Schedule</TabsTrigger>
        </TabsList>
        <TabsContent value="class">
            <Card>
                <CardHeader>
                    <CardTitle>Weekly Class Timetable</CardTitle>
                    <CardDescription>Your schedule for the current semester.</CardDescription>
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
                        {classSchedule.map((row) => (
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
        </TabsContent>
        <TabsContent value="exam">
            <Card>
                <CardHeader>
                    <CardTitle>Final Exam Schedule</CardTitle>
                    <CardDescription>Your final examination dates, times, and locations.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Time</TableHead>
                                <TableHead>Course</TableHead>
                                <TableHead>Room(s)</TableHead>
                            </TableRow>
                        </TableHeader>
                         <TableBody>
                        {examSchedule.map((exam) => (
                            <TableRow key={exam.course}>
                            <TableCell className="font-medium">{exam.date}</TableCell>
                            <TableCell>{exam.time}</TableCell>
                            <TableCell>{exam.course}</TableCell>
                            <TableCell><Badge variant="outline">{exam.room}</Badge></TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
