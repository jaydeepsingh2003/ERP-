'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const vision = "To be a leading institution in fostering innovation and excellence in education, preparing students for a dynamic global landscape.";
const mission = "To provide a transformative educational experience through high-quality teaching, research, and community engagement, empowering students to become ethical leaders and lifelong learners.";

const department = "B.Sc. Computer Science";
const programOutcomes = [
    { code: "PO1", text: "Engineering knowledge: Apply the knowledge of mathematics, science, engineering fundamentals, and an engineering specialization to the solution of complex engineering problems." },
    { code: "PO2", text: "Problem analysis: Identify, formulate, review research literature, and analyze complex engineering problems reaching substantiated conclusions using first principles of mathematics, natural sciences, and engineering sciences." },
    { code: "PO3", text: "Design/development of solutions: Design solutions for complex engineering problems and design system components or processes that meet the specified needs with appropriate consideration for the public health and safety, and the cultural, societal, and environmental considerations." },
];
const programSpecificOutcomes = [
    { code: "PSO1", text: "Ability to apply the knowledge of computer science and software engineering to solve real-world problems." },
    { code: "PSO2", text: "Ability to design and develop computer-based systems of varying complexity in the domains of software engineering, artificial intelligence, and data science." },
];
const courseOutcomes = [
    { course: "CS101 - Intro to Programming", outcomes: [
        { code: "CO1", text: "Understand fundamental programming constructs." },
        { code: "CO2", text: "Analyze and design algorithms to solve simple problems." },
    ]},
    { course: "MA202 - Linear Algebra", outcomes: [
        { code: "CO1", text: "Solve systems of linear equations using matrix methods." },
        { code: "CO2", text: "Understand vector spaces and linear transformations." },
    ]},
];

export default function StudentObePage() {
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
            <p className="text-muted-foreground">{vision}</p>
        </CardContent>
      </Card>

       <Card>
        <CardHeader>
            <CardTitle>Mission of the Institution</CardTitle>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground">{mission}</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <CardTitle>Department Outcomes: {department}</CardTitle>
            <CardDescription>Program Outcomes (POs) and Program Specific Outcomes (PSOs) for your department.</CardDescription>
        </CardHeader>
        <CardContent>
             <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="pos">
                    <AccordionTrigger>Program Outcomes (POs)</AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 list-disc pl-5">
                            {programOutcomes.map(po => (
                                <li key={po.code}><strong>{po.code}:</strong> {po.text}</li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="psos">
                    <AccordionTrigger>Program Specific Outcomes (PSOs)</AccordionTrigger>
                    <AccordionContent>
                         <ul className="space-y-2 list-disc pl-5">
                            {programSpecificOutcomes.map(pso => (
                                <li key={pso.code}><strong>{pso.code}:</strong> {pso.text}</li>
                            ))}
                        </ul>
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
                {courseOutcomes.map(course => (
                    <AccordionItem key={course.course} value={course.course}>
                        <AccordionTrigger>{course.course}</AccordionTrigger>
                        <AccordionContent>
                             <ul className="space-y-2 list-disc pl-5">
                                {course.outcomes.map(co => (
                                    <li key={co.code}><strong>{co.code}:</strong> {co.text}</li>
                                ))}
                            </ul>
                        </AccordionContent>
                    </AccordionItem>
                ))}
             </Accordion>
        </CardContent>
      </Card>

    </>
  );
}
