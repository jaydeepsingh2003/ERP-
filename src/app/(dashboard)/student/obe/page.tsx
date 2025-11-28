'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Target, Flag, Rocket } from 'lucide-react';

const visionMissionData = {
  department: 'Computer Science',
  vision: 'To be a center of excellence in computer science education and research, producing globally competent professionals.',
  mission: [
    'To provide a strong theoretical and practical background in computer science.',
    'To foster innovation and research through state-of-the-art facilities.',
    'To inculcate professional ethics and social responsibilities in students.',
  ],
};

const poData = [
    { code: 'PO-1', description: 'Engineering knowledge: Apply the knowledge of mathematics, science, engineering fundamentals, and an engineering specialization to the solution of complex engineering problems.' },
    { code: 'PO-2', description: 'Problem analysis: Identify, formulate, review research literature, and analyze complex engineering problems reaching substantiated conclusions using first principles of mathematics, natural sciences, and engineering sciences.' },
    { code: 'PO-3', description: 'Design/development of solutions: Design solutions for complex engineering problems and design system components or processes that meet the specified needs with appropriate consideration for the public health and safety, and the cultural, societal, and environmental considerations.' },
];

const psoData = [
    { code: 'PSO-1', description: 'Ability to design and develop computer programs in the areas related to algorithms, networking, web design, cloud computing, and data analytics.' },
    { code: 'PSO-2', description: 'Ability to apply the knowledge of software engineering principles and practices for developing quality software for scientific and business applications.' },
];

const courseOutcomes = [
    {
        courseCode: 'CS101',
        courseName: 'Introduction to Programming',
        outcomes: [
            { code: 'CO-1', description: 'Understand basic programming concepts.', mappedPOs: ['PO-1'] },
            { code: 'CO-2', description: 'Write, compile, and debug programs.', mappedPOs: ['PO-2', 'PO-3'] },
            { code: 'CO-3', description: 'Use data structures like arrays and lists.', mappedPOs: ['PO-2'] },
        ]
    },
    {
        courseCode: 'CS202',
        courseName: 'Data Structures',
        outcomes: [
            { code: 'CO-1', description: 'Analyze the complexity of algorithms.', mappedPOs: ['PO-1', 'PO-2'] },
            { code: 'CO-2', description: 'Implement advanced data structures like trees and graphs.', mappedPOs: ['PO-3'] },
        ]
    }
];

export default function StudentObePage() {

  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Outcome-Based Education (OBE)</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rocket className="h-6 w-6 text-primary"/>
            Vision & Mission
          </CardTitle>
          <CardDescription>Department of {visionMissionData.department}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2"><Target /> Vision</h3>
            <p className="text-muted-foreground">{visionMissionData.vision}</p>
          </div>
          <div>
            <h3 className="font-semibold text-lg mb-2 flex items-center gap-2"><Flag /> Mission</h3>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground">
              {visionMissionData.mission.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="po">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="po">Program Outcomes (POs)</TabsTrigger>
          <TabsTrigger value="pso">Program Specific Outcomes (PSOs)</TabsTrigger>
          <TabsTrigger value="co">Course Outcomes (COs)</TabsTrigger>
        </TabsList>
        <TabsContent value="po">
          <Card>
            <CardHeader>
              <CardTitle>Program Outcomes</CardTitle>
              <CardDescription>These are the broad outcomes expected from graduates of the program.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {poData.map(po => (
                  <AccordionItem key={po.code} value={po.code}>
                    <AccordionTrigger className="text-base">{po.code}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {po.description}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="pso">
          <Card>
            <CardHeader>
              <CardTitle>Program Specific Outcomes</CardTitle>
              <CardDescription>These outcomes are specific to the Computer Science program.</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {psoData.map(pso => (
                  <AccordionItem key={pso.code} value={pso.code}>
                    <AccordionTrigger className="text-base">{pso.code}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {pso.description}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="co">
            <Card>
                <CardHeader>
                    <CardTitle>Course Outcomes</CardTitle>
                    <CardDescription>These are the specific outcomes for each course you are enrolled in.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Accordion type="multiple" className="w-full space-y-4">
                        {courseOutcomes.map(course => (
                             <AccordionItem key={course.courseCode} value={course.courseCode}>
                                <AccordionTrigger className="text-lg p-4 bg-muted rounded-md">{course.courseCode} - {course.courseName}</AccordionTrigger>
                                <AccordionContent className="p-4">
                                    <Accordion type="single" collapsible className="w-full">
                                        {course.outcomes.map(co => (
                                             <AccordionItem key={co.code} value={co.code}>
                                                <AccordionTrigger>
                                                    <div className="flex justify-between items-center w-full">
                                                        <span>{co.code}</span>
                                                        <div className="flex gap-2">
                                                            {co.mappedPOs.map(po => <Badge key={po} variant="outline">{po}</Badge>)}
                                                        </div>
                                                    </div>
                                                </AccordionTrigger>
                                                <AccordionContent className="text-muted-foreground">
                                                     {co.description}
                                                </AccordionContent>
                                             </AccordionItem>
                                        ))}
                                    </Accordion>
                                </AccordionContent>
                             </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
