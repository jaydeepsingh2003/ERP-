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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function FacultyAttendancePage() {

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Manage Attendance</h1>
      </div>
      <Card>
          <CardHeader>
            <CardTitle>Mark Attendance</CardTitle>
            <CardDescription>Select a class you are teaching to mark attendance.</CardDescription>
            <div className="flex flex-col md:flex-row gap-4 pt-4">
              <Select>
                <SelectTrigger className="w-full md:w-[280px]">
                  <SelectValue placeholder="Select a Class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cs101">CS101 - Intro to Programming</SelectItem>
                  <SelectItem value="ma202">MA202 - Linear Algebra</SelectItem>
                  <SelectItem value="ph105">PH105 - Classical Mechanics</SelectItem>
                </SelectContent>
              </Select>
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
                 <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                        Select a class to see student list.
                    </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Button className="mt-4" disabled>Submit Attendance</Button>
          </CardContent>
        </Card>
    </>
  );
}
