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
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { Student } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const mockStudents: Student[] = [
  { id: '1', name: 'Liam Johnson', rollNumber: 'CS101' },
  { id: '2', name: 'Olivia Smith', rollNumber: 'CS102' },
  { id: '3', name: 'Noah Williams', rollNumber: 'CS103' },
  { id: '4', name: 'Emma Brown', rollNumber: 'CS104' },
  { id: '5', name: 'James Jones', rollNumber: 'CS105' },
];

const attendanceData = [
  { name: 'Mon', Present: 90, Absent: 10 },
  { name: 'Tue', Present: 85, Absent: 15 },
  { name: 'Wed', Present: 95, Absent: 5 },
  { name: 'Thu', Present: 88, Absent: 12 },
  { name: 'Fri', Present: 92, Absent: 8 },
];

export default function AttendancePage() {
  const [date, setDate] = React.useState<Date | undefined>(new Date());

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Attendance Tracking</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Mark Attendance</CardTitle>
            <CardDescription>Select a class and date to mark attendance.</CardDescription>
            <div className="flex flex-col md:flex-row gap-4 pt-4">
              <Select>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder="Select Class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cs101">CS101 - Intro to Programming</SelectItem>
                  <SelectItem value="ma202">MA202 - Linear Algebra</SelectItem>
                  <SelectItem value="ph105">PH105 - Classical Mechanics</SelectItem>
                </SelectContent>
              </Select>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={'outline'}
                    className={cn(
                      'w-full md:w-[240px] justify-start text-left font-normal',
                      !date && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Roll Number</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead className="text-center">Present</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>{student.rollNumber}</TableCell>
                    <TableCell className="font-medium">{student.name}</TableCell>
                    <TableCell className="text-center">
                      <Checkbox id={`att-${student.id}`} defaultChecked/>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Button className="mt-4">Submit Attendance</Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Attendance Analytics</CardTitle>
            <CardDescription>Weekly attendance trend for CS101.</CardDescription>
          </CardHeader>
          <CardContent>
             <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={attendanceData}
                  margin={{
                    top: 5,
                    right: 20,
                    left: -10,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        borderColor: 'hsl(var(--border))'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="Present" fill="hsl(var(--primary))" />
                  <Bar dataKey="Absent" fill="hsl(var(--destructive))" />
                </BarChart>
            </ResponsiveContainer>
            <Alert className="mt-4">
              <AlertTitle>AI Prediction</AlertTitle>
              <AlertDescription>
                Attendance is predicted to drop by 5% next week due to upcoming mid-term exams. Consider a revision session to boost engagement.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
