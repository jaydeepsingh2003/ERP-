
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useFirebase, errorEmitter, FirestorePermissionError, useQuery, useMemoFirebase } from '@/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader, ArrowRight } from 'lucide-react';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Logo } from '@/components/logo';
import jsPDF from 'jspdf';

const applicationSchema = z.object({
  // Personal Info
  fullName: z.string().min(1, 'Full Name is required.'),
  dateOfBirth: z.string().min(1, 'Date of Birth is required.'),
  gender: z.string().min(1, 'Please select a gender.'),
  category: z.string().min(1, 'Please select a category.'),
  nationality: z.string().min(1, 'Nationality is required.'),
  domicile: z.string().min(1, 'Domicile state is required.'),
  bloodGroup: z.string().optional(),
  aadhaarNumber: z.string().optional(),
  mobileNumber: z.string().min(10, 'A valid mobile number is required.'),
  email: z.string().email('Invalid email address.'),
  permanentAddress: z.string().min(1, 'Permanent Address is required.'),
  
  // Parent/Guardian Info
  fatherName: z.string().min(1, "Father's name is required."),
  motherName: z.string().min(1, "Mother's name is required."),
  fatherOccupation: z.string().optional(),
  motherOccupation: z.string().optional(),
  annualFamilyIncome: z.string().min(1, 'Annual family income is required.'),

  // Academic Details
  qualifyingExamStatus: z.enum(['Passed', 'Appearing']),
  board10: z.string().min(1, '10th Board is required.'),
  school10: z.string().min(1, '10th School is required.'),
  year10: z.string().min(4, 'Invalid year.').max(4, 'Invalid year.'),
  rollNumber10: z.string().min(1, '10th Roll Number is required.'),
  marks10: z.coerce.number().min(0).max(100, 'Percentage cannot exceed 100.'),
  
  board12: z.string().min(1, '12th Board is required.'),
  school12: z.string().min(1, '12th School is required.'),
  year12: z.string().min(4, 'Invalid year.').max(4, 'Invalid year.'),
  rollNumber12: z.string().min(1, '12th Roll Number is required.'),
  marks12: z.coerce.number().min(0).max(100, 'Percentage cannot exceed 100.'),
  pcmPercentage: z.coerce.number().min(0).max(100, 'Percentage cannot exceed 100.'),

  // Entrance Exam
  entranceExamName: z.string().optional(),
  entranceExamRollNumber: z.string().optional(),
  entranceExamRank: z.string().optional(),

  // Preferences
  preferredStream: z.string().min(1, 'Please select a preferred stream.'),

  // Document Uploads
  photo: z.any().optional(),
  signature: z.any().optional(),
  marksheet10: z.any().optional(),
  marksheet12: z.any().optional(),
  categoryCertificate: z.any().optional(),
  domicileCertificate: z.any().optional(),
  idProof: z.any().optional(),
});


type ApplicationFormValues = z.infer<typeof applicationSchema>;

function AdmissionForm() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const programsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'programs') : null, [firestore]);
  const { data: programs, isLoading: isLoadingPrograms } = useQuery(programsQuery);

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      fullName: '',
      dateOfBirth: '',
      gender: '',
      category: '',
      nationality: 'Indian',
      domicile: '',
      bloodGroup: '',
      aadhaarNumber: '',
      mobileNumber: '',
      email: '',
      permanentAddress: '',
      fatherName: '',
      motherName: '',
      fatherOccupation: '',
      motherOccupation: '',
      annualFamilyIncome: '',
      qualifyingExamStatus: 'Passed',
      board10: '',
      school10: '',
      year10: '',
      rollNumber10: '',
      marks10: 0,
      board12: '',
      school12: '',
      year12: '',
      rollNumber12: '',
      marks12: 0,
      pcmPercentage: 0,
      entranceExamName: '',
      entranceExamRollNumber: '',
      entranceExamRank: '',
      preferredStream: '',
    },
  });

  const generatePdf = (data: ApplicationFormValues) => {
    const doc = new jsPDF();
    let y = 15;

    const addSection = (title: string) => {
      if (y > 260) { doc.addPage(); y = 15; }
      doc.setFont('helvetica', 'bold');
      doc.text(title, 10, y);
      doc.setFont('helvetica', 'normal');
      y += 8;
    }

    const addField = (label: string, value: string | number | undefined | null) => {
       if (y > 270) { doc.addPage(); y = 15; }
       if (value) {
         doc.text(`${label}:`, 15, y);
         doc.text(String(value), 65, y);
         y += 7;
       }
    }
    
    doc.setFontSize(18);
    doc.text("Admission Application Summary", 105, 10, { align: 'center'});
    doc.setFontSize(11);

    addSection("Personal Information");
    addField("Full Name", data.fullName);
    addField("Date of Birth", data.dateOfBirth);
    addField("Gender", data.gender);
    addField("Category", data.category);
    addField("Nationality", data.nationality);
    addField("Domicile", data.domicile);
    addField("Blood Group", data.bloodGroup);
    addField("Aadhaar Number", data.aadhaarNumber);
    addField("Mobile Number", data.mobileNumber);
    addField("Email", data.email);
    addField("Permanent Address", data.permanentAddress);

    addSection("Parent / Guardian Details");
    addField("Father's Name", data.fatherName);
    addField("Mother's Name", data.motherName);
    addField("Father's Occupation", data.fatherOccupation);
    addField("Mother's Occupation", data.motherOccupation);
    addField("Annual Family Income (INR)", data.annualFamilyIncome);

    addSection("Academic Details");
    addField("Qualifying Exam Status", data.qualifyingExamStatus);
    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text("Class 10th Details", 15, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    addField("Board", data.board10);
    addField("School", data.school10);
    addField("Year of Passing", data.year10);
    addField("Roll Number", data.rollNumber10);
    addField("Percentage", `${data.marks10}%`);

    y += 5;
    doc.setFont('helvetica', 'bold');
    doc.text("Class 12th Details", 15, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    addField("Board", data.board12);
    addField("School/College", data.school12);
    addField("Year of Passing", data.year12);
    addField("Roll Number", data.rollNumber12);
    addField("Aggregate %", `${data.marks12}%`);
    addField("PCM %", `${data.pcmPercentage}%`);

    addSection("Entrance Exam");
    addField("Exam Name", data.entranceExamName);
    addField("Roll Number", data.entranceExamRollNumber);
    addField("Rank/Score", data.entranceExamRank);
    
    addSection("Preferences");
    addField("Preferred Stream", data.preferredStream);

    doc.save(`Application-${data.fullName.replace(/ /g, '_')}.pdf`);
  }

  const onSubmit: SubmitHandler<ApplicationFormValues> = async (data) => {
    if (!firestore) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not connect to the database. Please try again later.",
      });
      return;
    }
    setIsSubmitting(true);

    const { photo, signature, marksheet10, marksheet12, categoryCertificate, domicileCertificate, idProof, ...formData } = data;
    
    // In a real app, you would handle file uploads to Firebase Storage here and get URLs
    const documentUploads = {
      photo: photo?.length > 0 ? "simulated/path/to/photo" : null,
      signature: signature?.length > 0 ? "simulated/path/to/signature" : null,
      marksheet10: marksheet10?.length > 0 ? "simulated/path/to/marksheet10" : null,
      marksheet12: marksheet12?.length > 0 ? "simulated/path/to/marksheet12" : null,
    }

    const applicationData = {
      studentRef: null, // No user yet, so this is null
      status: 'submitted',
      formData: {
        ...formData,
        program: data.preferredStream // Match program to the schema
      },
      documents: documentUploads, 
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
        const applicationsRef = collection(firestore, 'applications');
        await addDoc(applicationsRef, applicationData);

      toast({
        title: "Application Submitted!",
        description: "Your application has been received and is being downloaded.",
      });

      generatePdf(data);
      form.reset();
    } catch (error) {
      console.error("Error submitting application:", error);
      const permissionError = new FirestorePermissionError({
          path: 'applications',
          operation: 'create',
          requestResourceData: applicationData,
      });
      errorEmitter.emit('permission-error', permissionError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Admission Application Form</CardTitle>
        <CardDescription>Please fill out all sections carefully and accurately.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            
            {/* Personal Information */}
            <div className="space-y-4 border-t pt-6">
                <h3 className="text-lg font-semibold">1. Personal Information</h3>
                <FormField control={form.control} name="fullName" render={({ field }) => (
                    <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="As per 10th marksheet" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <div className="grid md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
                        <FormItem><FormLabel>Date of Birth</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="gender" render={({ field }) => (
                        <FormItem><FormLabel>Gender</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select Gender" /></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                    )}/>
                </div>
                 <div className="grid md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="category" render={({ field }) => (
                        <FormItem><FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select Category" /></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="General">General</SelectItem><SelectItem value="SC">SC</SelectItem><SelectItem value="ST">ST</SelectItem><SelectItem value="OBC">OBC</SelectItem><SelectItem value="EWS">EWS</SelectItem></SelectContent></Select><FormMessage /></FormItem>
                    )}/>
                     <FormField control={form.control} name="nationality" render={({ field }) => (
                        <FormItem><FormLabel>Nationality</FormLabel><FormControl><Input placeholder="e.g., Indian" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                 <div className="grid md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="domicile" render={({ field }) => (
                        <FormItem><FormLabel>Domicile State</FormLabel><FormControl><Input placeholder="e.g., Karnataka" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                    <FormField control={form.control} name="bloodGroup" render={({ field }) => (
                        <FormItem><FormLabel>Blood Group (Optional)</FormLabel><FormControl><Input placeholder="e.g., O+" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                <FormField control={form.control} name="aadhaarNumber" render={({ field }) => (
                    <FormItem><FormLabel>Aadhaar Number (Optional)</FormLabel><FormControl><Input placeholder="xxxx-xxxx-xxxx" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
                <div className="grid md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="mobileNumber" render={({ field }) => (
                        <FormItem><FormLabel>Mobile Number</FormLabel><FormControl><Input placeholder="+91 ..." {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                     <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" placeholder="your.email@example.com" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                 <FormField control={form.control} name="permanentAddress" render={({ field }) => (
                    <FormItem><FormLabel>Permanent Address</FormLabel><FormControl><Textarea placeholder="Your full permanent address" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>
            
            {/* Parent / Guardian Details */}
            <div className="space-y-4 border-t pt-6">
                 <h3 className="text-lg font-semibold">2. Parent / Guardian Details</h3>
                 <div className="grid md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="fatherName" render={({ field }) => (
                        <FormItem><FormLabel>Father's Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                     <FormField control={form.control} name="motherName" render={({ field }) => (
                        <FormItem><FormLabel>Mother's Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                 </div>
                  <div className="grid md:grid-cols-2 gap-4">
                     <FormField control={form.control} name="fatherOccupation" render={({ field }) => (
                        <FormItem><FormLabel>Father's Occupation</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                     <FormField control={form.control} name="motherOccupation" render={({ field }) => (
                        <FormItem><FormLabel>Mother's Occupation</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                 </div>
                  <FormField control={form.control} name="annualFamilyIncome" render={({ field }) => (
                    <FormItem><FormLabel>Annual Family Income (INR)</FormLabel><FormControl><Input placeholder="e.g., 500000" {...field} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>

             {/* Academic Details */}
            <div className="space-y-6 border-t pt-6">
                <h3 className="text-lg font-semibold">3. Academic Details</h3>
                <FormField control={form.control} name="qualifyingExamStatus" render={({ field }) => (
                    <FormItem><FormLabel>Qualifying Exam Status (12th Grade)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                        <SelectContent><SelectItem value="Passed">Passed</SelectItem><SelectItem value="Appearing">Appearing</SelectItem></SelectContent></Select>
                    <FormMessage /></FormItem>
                )}/>
                <div className="space-y-4 p-4 border rounded-md">
                     <h4 className="font-medium">Class 10th Details</h4>
                     <div className="grid md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="board10" render={({ field }) => (
                            <FormItem><FormLabel>Board</FormLabel><FormControl><Input placeholder="e.g., CBSE" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="school10" render={({ field }) => (
                            <FormItem><FormLabel>School Name</FormLabel><FormControl><Input placeholder="School Name & City" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                     </div>
                     <div className="grid md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="year10" render={({ field }) => (
                            <FormItem><FormLabel>Year of Passing</FormLabel><FormControl><Input placeholder="e.g., 2022" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="rollNumber10" render={({ field }) => (
                            <FormItem><FormLabel>Roll Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="marks10" render={({ field }) => (
                            <FormItem><FormLabel>Percentage (%)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                     </div>
                </div>
                 <div className="space-y-4 p-4 border rounded-md">
                     <h4 className="font-medium">Class 12th Details</h4>
                     <div className="grid md:grid-cols-2 gap-4">
                        <FormField control={form.control} name="board12" render={({ field }) => (
                            <FormItem><FormLabel>Board</FormLabel><FormControl><Input placeholder="e.g., State Board" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="school12" render={({ field }) => (
                            <FormItem><FormLabel>School/College Name</FormLabel><FormControl><Input placeholder="College Name & City" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                     </div>
                     <div className="grid md:grid-cols-3 gap-4">
                        <FormField control={form.control} name="year12" render={({ field }) => (
                            <FormItem><FormLabel>Year of Passing</FormLabel><FormControl><Input placeholder="e.g., 2024" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="rollNumber12" render={({ field }) => (
                            <FormItem><FormLabel>Roll Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="marks12" render={({ field }) => (
                            <FormItem><FormLabel>Aggregate %</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                     </div>
                      <FormField control={form.control} name="pcmPercentage" render={({ field }) => (
                            <FormItem><FormLabel>PCM % (Physics, Chemistry, Maths)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                </div>
            </div>

            {/* Entrance Exam */}
            <div className="space-y-4 border-t pt-6">
                <h3 className="text-lg font-semibold">4. Entrance Exam Details</h3>
                <div className="grid md:grid-cols-3 gap-4">
                     <FormField control={form.control} name="entranceExamName" render={({ field }) => (
                        <FormItem><FormLabel>Exam Name</FormLabel><FormControl><Input placeholder="e.g., JEE Main" {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                     <FormField control={form.control} name="entranceExamRollNumber" render={({ field }) => (
                        <FormItem><FormLabel>Application/Roll No.</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                     <FormField control={form.control} name="entranceExamRank" render={({ field }) => (
                        <FormItem><FormLabel>Rank/Score</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
            </div>
            
            {/* Preferences */}
            <div className="space-y-4 border-t pt-6">
                <h3 className="text-lg font-semibold">5. Course & College Preferences</h3>
                <FormField control={form.control} name="preferredStream" render={({ field }) => (
                    <FormItem><FormLabel>Preferred Stream/Branch</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoadingPrograms}><FormControl><SelectTrigger><SelectValue placeholder="Select a program" /></SelectTrigger></FormControl>
                        <SelectContent>{programs?.map(p => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select>
                    <FormMessage /></FormItem>
                )}/>
            </div>

            {/* Document Uploads */}
            <div className="space-y-4 border-t pt-6">
                <h3 className="text-lg font-semibold">6. Document Uploads</h3>
                <p className="text-sm text-muted-foreground">Please upload clear, scanned copies. Max size 500KB per file.</p>
                 <FormField control={form.control} name="photo" render={({ field }) => (
                    <FormItem><FormLabel>Passport Size Photograph</FormLabel><FormControl><Input type="file" {...form.register('photo')} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="signature" render={({ field }) => (
                    <FormItem><FormLabel>Signature</FormLabel><FormControl><Input type="file" {...form.register('signature')} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="marksheet10" render={({ field }) => (
                    <FormItem><FormLabel>Class 10th Marksheet</FormLabel><FormControl><Input type="file" {...form.register('marksheet10')} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="marksheet12" render={({ field }) => (
                    <FormItem><FormLabel>Class 12th Marksheet</FormLabel><FormControl><Input type="file" {...form.register('marksheet12')} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="categoryCertificate" render={({ field }) => (
                    <FormItem><FormLabel>Category Certificate (if applicable)</FormLabel><FormControl><Input type="file" {...form.register('categoryCertificate')} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="domicileCertificate" render={({ field }) => (
                    <FormItem><FormLabel>Domicile Certificate (if applicable)</FormLabel><FormControl><Input type="file" {...form.register('domicileCertificate')} /></FormControl><FormMessage /></FormItem>
                )}/>
                 <FormField control={form.control} name="idProof" render={({ field }) => (
                    <FormItem><FormLabel>ID Proof (Aadhaar/Passport)</FormLabel><FormControl><Input type="file" {...form.register('idProof')} /></FormControl><FormMessage /></FormItem>
                )}/>
            </div>


            <Button type="submit" disabled={isSubmitting} size="lg" className="w-full">
              {isSubmitting ? <><Loader className="mr-2 h-4 w-4 animate-spin"/> Submitting...</> : 'Submit Application'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}


export default function ApplyPage() {

    return (
        <div className="flex flex-col min-h-screen bg-background">
             <header className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 border-b">
                <Logo />
                <Button asChild variant="secondary">
                    <Link href="/">Back to Home</Link>
                </Button>
             </header>
             <main className="flex-grow py-8 md:py-12">
                 <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                     <AdmissionForm />
                 </div>
             </main>
        </div>
    )
}
