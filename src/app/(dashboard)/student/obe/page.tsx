'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { useFirebase, useQuery, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc, query, where } from 'firebase/firestore';
import { Loader } from 'lucide-react';

export default function StudentObePage() {
  const { firestore, user } = useFirebase();

  // Fetch vision and mission
  const visionRef = useMemoFirebase(() => firestore ? doc(firestore, 'vision', 'main') : null, [firestore]);
  const { data: visionData, isLoading: isLoadingVision } = useDoc(visionRef);
  const missionRef = useMemoFirebase(() => firestore ? doc(firestore, 'mission', 'main') : null, [firestore]);
  const { data: missionData, isLoading: isLoadingMission } = useDoc(missionRef);
  
  // Fetch student profile to get program
  const studentProfileRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'students', user.uid);
  }, [firestore, user]);
  const { data: studentProfile, isLoading: isLoadingStudentProfile } = useDoc(studentProfileRef);
  
  // Fetch program ID from program name
  const programsQuery = useMemoFirebase(() => {
    if (!firestore || !studentProfile?.program) return null;
    return query(collection(firestore, 'programs'), where('name', '==', studentProfile.program));
  }, [firestore, studentProfile]);
  const { data: programs, isLoading: isLoadingPrograms } = useQuery(programsQuery);
  const programId = programs?.[0]?.id;

  // Fetch POs and PSOs for the student's program
  const posQuery = useMemoFirebase(() => {
    if (!firestore || !programId) return null;
    return collection(firestore, 'programs', programId, 'programOutcomes');
  }, [firestore, programId]);
  const { data: programOutcomes, isLoading: isLoadingPOs } = useQuery(posQuery);
  
  const psosQuery = useMemoFirebase(() => {
    if (!firestore || !programId) return null;
    return collection(firestore, 'programs', programId, 'programSpecificOutcomes');
  }, [firestore, programId]);
  const { data: programSpecificOutcomes, isLoading: isLoadingPSOs } = useQuery(psosQuery);
  
  // Fetch student's enrolled courses and their outcomes
  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'attendance');
  }, [firestore, user]);
  const { data: allAttendance, isLoading: isLoadingAttendance } = useQuery(attendanceQuery);
  
  const enrolledCourseIds = React.useMemo(() => {
    if (!user || !allAttendance) return [];
    const ids = new Set<string>();
    allAttendance.forEach(session => {
        if (session.present && user.uid in session.present) {
            ids.add(session.courseRef);
        }
    });
    return Array.from(ids);
  }, [user, allAttendance]);

  const enrolledCoursesQuery = useMemoFirebase(() => {
    if (!firestore || enrolledCourseIds.length === 0) return null;
    return query(collection(firestore, 'courses'), where('__name__', 'in', enrolledCourseIds));
  }, [firestore, enrolledCourseIds]);
  const { data: courseOutcomes, isLoading: isLoadingCourses } = useQuery(enrolledCoursesQuery);


  const isLoading = isLoadingVision || isLoadingMission || isLoadingStudentProfile || isLoadingPrograms || isLoadingPOs || isLoadingPSOs || isLoadingAttendance || isLoadingCourses;

  if (isLoading) {
    return <div className="flex justify-center items-center h-full"><Loader className="animate-spin" /></div>
  }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Outcome-Based Education</h1>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>Vision of the Institution</CardTitle>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground">{visionData?.text || 'Vision not set.'}</p>
        </CardContent>
      </Card>

       <Card>
        <CardHeader>
            <CardTitle>Mission of the Institution</CardTitle>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground">{missionData?.text || 'Mission not set.'}</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle>Department Outcomes: {studentProfile?.program || 'N/A'}</CardTitle>
            <CardDescription>Program Outcomes (POs) and Program Specific Outcomes (PSOs) for your department.</CardDescription>
        </CardHeader>
        <CardContent>
             <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="pos">
                    <AccordionTrigger>Program Outcomes (POs)</AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 list-disc pl-5">
                            {programOutcomes?.map(po => (
                                <li key={po.id}><strong>{po.code}:</strong> {po.text}</li>
                            ))}
                        </ul>
                        {(!programOutcomes || programOutcomes.length === 0) && <p className="text-muted-foreground">No Program Outcomes defined.</p>}
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="psos">
                    <AccordionTrigger>Program Specific Outcomes (PSOs)</AccordionTrigger>
                    <AccordionContent>
                         <ul className="space-y-2 list-disc pl-5">
                            {programSpecificOutcomes?.map(pso => (
                                <li key={pso.id}><strong>{pso.code}:</strong> {pso.text}</li>
                            ))}
                        </ul>
                         {(!programSpecificOutcomes || programSpecificOutcomes.length === 0) && <p className="text-muted-foreground">No Program Specific Outcomes defined.</p>}
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle>Course Outcomes (COs)</CardTitle>
            <CardDescription>Learning outcomes for the courses you are enrolled in.</CardDescription>
        </CardHeader>
        <CardContent>
             <Accordion type="multiple" className="w-full">
                {courseOutcomes?.map(course => (
                    <AccordionItem key={course.id} value={course.id}>
                        <AccordionTrigger>{course.code} - {course.name}</AccordionTrigger>
                        <AccordionContent>
                             <ul className="space-y-2 list-disc pl-5">
                                {course.clo?.map((co: any, index: number) => (
                                    <li key={index}><strong>{co.code}:</strong> {co.text}</li>
                                ))}
                            </ul>
                            {(!course.clo || course.clo.length === 0) && <p className="text-muted-foreground">No Course Outcomes defined for this course.</p>}
                        </AccordionContent>
                    </AccordionItem>
                ))}
             </Accordion>
             {(!courseOutcomes || courseOutcomes.length === 0) && <p className="text-muted-foreground">No enrolled courses with outcomes found.</p>}
        </CardContent>
      </Card>

    </>
  );
}
