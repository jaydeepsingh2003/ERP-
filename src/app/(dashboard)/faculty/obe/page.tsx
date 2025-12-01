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

export default function FacultyObePage() {
  const { firestore, user } = useFirebase();

  // Fetch vision and mission
  const visionRef = useMemoFirebase(() => firestore ? doc(firestore, 'vision', 'main') : null, [firestore]);
  const { data: visionData, isLoading: isLoadingVision } = useDoc(visionRef);
  const missionRef = useMemoFirebase(() => firestore ? doc(firestore, 'mission', 'main') : null, [firestore]);
  const { data: missionData, isLoading: isLoadingMission } = useDoc(missionRef);
  
  // 1. Fetch faculty's profile to get assigned courses
    const facultyProfileRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'faculties', user.uid);
    }, [firestore, user]);
    const { data: facultyProfile, isLoading: isLoadingFacultyProfile } = useDoc(facultyProfileRef);

    // 2. Fetch the actual course documents based on the IDs from the profile
    const coursesQuery = useMemoFirebase(() => {
        if (!firestore || !facultyProfile?.courses || facultyProfile.courses.length === 0) return null;
        return query(collection(firestore, 'courses'), where('__name__', 'in', facultyProfile.courses));
    }, [firestore, facultyProfile]);
    const { data: myCourses, isLoading: isLoadingCourses } = useQuery(coursesQuery);

    const programNames = React.useMemo(() => {
        if (!myCourses) return [];
        return [...new Set(myCourses.map(c => c.program))];
    }, [myCourses]);


    // Fetch program IDs from program names
    const programsQuery = useMemoFirebase(() => {
        if (!firestore || programNames.length === 0) return null;
        return query(collection(firestore, 'programs'), where('name', 'in', programNames));
    }, [firestore, programNames]);
    const { data: programs, isLoading: isLoadingPrograms } = useQuery(programsQuery);

    // Assuming a faculty might be associated with multiple programs via their courses
    const programIds = React.useMemo(() => programs?.map(p => p.id) || [], [programs]);

    // Fetch POs and PSOs for all associated programs
    // Note: This could be optimized if a faculty is only ever in one program.
    const { data: allPOs, isLoading: isLoadingPOs } = useQuery(useMemoFirebase(() => {
        if (!firestore || programIds.length === 0) return null;
        // This is a simplified query. For a real-world scenario with many programs,
        // you might need separate queries or a different data structure.
        return query(collectionGroup(firestore, 'programOutcomes'), where('programRef', 'in', programIds.map(id => `programs/${id}`)));
    }, [firestore, programIds]));

    const { data: allPSOs, isLoading: isLoadingPSOs } = useQuery(useMemoFirebase(() => {
        if (!firestore || programIds.length === 0) return null;
        return query(collectionGroup(firestore, 'programSpecificOutcomes'), where('programRef', 'in', programIds.map(id => `programs/${id}`)));
    }, [firestore, programIds]));


  const isLoading = isLoadingVision || isLoadingMission || isLoadingFacultyProfile || isLoadingCourses || isLoadingPrograms || isLoadingPOs || isLoadingPSOs;

  if (isLoading) {
    return <div className="flex justify-center items-center h-full"><Loader className="animate-spin" /></div>
  }

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">My OBE Overview</h1>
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
            <CardTitle>Department Outcomes</CardTitle>
            <CardDescription>Program Outcomes (POs) and Program Specific Outcomes (PSOs) for the programs you teach.</CardDescription>
        </CardHeader>
        <CardContent>
             <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="pos">
                    <AccordionTrigger>Program Outcomes (POs)</AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 list-disc pl-5">
                            {allPOs?.map(po => (
                                <li key={po.id}><strong>{po.code}:</strong> {po.text}</li>
                            ))}
                        </ul>
                        {(!allPOs || allPOs.length === 0) && <p className="text-muted-foreground">No Program Outcomes defined for your programs.</p>}
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="psos">
                    <AccordionTrigger>Program Specific Outcomes (PSOs)</AccordionTrigger>
                    <AccordionContent>
                         <ul className="space-y-2 list-disc pl-5">
                            {allPSOs?.map(pso => (
                                <li key={pso.id}><strong>{pso.code}:</strong> {pso.text}</li>
                            ))}
                        </ul>
                         {(!allPSOs || allPSOs.length === 0) && <p className="text-muted-foreground">No Program Specific Outcomes defined for your programs.</p>}
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <CardTitle>Course Learning Outcomes (CLOs)</CardTitle>
            <CardDescription>Learning outcomes for the courses you are assigned.</CardDescription>
        </CardHeader>
        <CardContent>
             <Accordion type="multiple" className="w-full">
                {myCourses?.map(course => (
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
             {(!myCourses || myCourses.length === 0) && <p className="text-muted-foreground">No assigned courses found.</p>}
        </CardContent>
      </Card>

    </>
  );
}
