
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
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  useFirebase,
  useQuery,
  useDoc,
  useMemoFirebase,
  errorEmitter,
  FirestorePermissionError,
} from '@/firebase';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  collectionGroup,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader, PlusCircle, Trash2 } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

// Vision & Mission Form
const visionMissionSchema = z.object({
  vision: z.string().min(10, 'Vision statement is required.'),
  mission: z.string().min(10, 'Mission statement is required.'),
});
type VisionMissionValues = z.infer<typeof visionMissionSchema>;

function VisionMissionForm() {
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const visionRef = useMemoFirebase(() => firestore ? doc(firestore, 'vision', 'main') : null, [firestore]);
  const missionRef = useMemoFirebase(() => firestore ? doc(firestore, 'mission', 'main') : null, [firestore]);

  const { data: visionData, isLoading: isLoadingVision } = useDoc(visionRef);
  const { data: missionData, isLoading: isLoadingMission } = useDoc(missionRef);

  const form = useForm<VisionMissionValues>({
    resolver: zodResolver(visionMissionSchema),
    defaultValues: { vision: '', mission: '' },
  });

  React.useEffect(() => {
    if (visionData) form.setValue('vision', visionData.text);
    if (missionData) form.setValue('mission', missionData.text);
  }, [visionData, missionData, form]);

  const onSubmit = async (data: VisionMissionValues) => {
    if (!visionRef || !missionRef) return;
    try {
      // Using Promise.all to update both documents concurrently
      await Promise.all([
        updateDoc(visionRef, { text: data.vision }),
        updateDoc(missionRef, { text: data.mission })
      ]);
      toast({ title: 'Success', description: 'Vision and Mission have been updated.' });
    } catch (error: any) {
        console.error("Failed to update vision/mission", error);
         // Emit a more generic error since it could be one of two paths
        const permissionError = new FirestorePermissionError({
            path: 'vision/main or mission/main',
            operation: 'update',
            requestResourceData: data,
        });
        errorEmitter.emit('permission-error', permissionError);
    }
  };

  if (isLoadingVision || isLoadingMission) {
    return <div className="flex justify-center"><Loader className="animate-spin"/></div>
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Institution Vision & Mission</CardTitle>
        <CardDescription>Set the guiding principles for the institution.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="vision"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vision</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mission"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mission</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Saving...' : 'Save Statements'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

// Programs & Outcomes Management
function ProgramsOutcomesManagement() {
  const { firestore } = useFirebase();
  const programsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'programs') : null, [firestore]);
  const { data: programs, isLoading: isLoadingPrograms } = useQuery(programsQuery);
  const [selectedProgramId, setSelectedProgramId] = React.useState<string | null>(null);

  const posQuery = useMemoFirebase(() => {
    if (!firestore || !selectedProgramId) return null;
    return collection(firestore, 'programs', selectedProgramId, 'programOutcomes');
  }, [firestore, selectedProgramId]);
  const { data: pos } = useQuery(posQuery);
  
  const psosQuery = useMemoFirebase(() => {
    if (!firestore || !selectedProgramId) return null;
    return collection(firestore, 'programs', selectedProgramId, 'programSpecificOutcomes');
  }, [firestore, selectedProgramId]);
  const { data: psos } = useQuery(psosQuery);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Programs & Outcomes</CardTitle>
        <CardDescription>Manage academic programs and their respective POs and PSOs.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Programs</h3>
            <AddProgramDialog />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Program Name</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingPrograms ? <TableRow><TableCell colSpan={2} className="text-center"><Loader className="mx-auto animate-spin"/></TableCell></TableRow> : 
             programs && programs.map(program => (
                <TableRow 
                    key={program.id} 
                    onClick={() => setSelectedProgramId(program.id)}
                    className={cn("cursor-pointer", selectedProgramId === program.id && "bg-muted/50")}
                >
                    <TableCell>{program.name}</TableCell>
                    <TableCell className="text-right"><DeleteDialog collection="programs" docId={program.id} name={program.name}/></TableCell>
                </TableRow>
             ))}
          </TableBody>
        </Table>

        {selectedProgramId && (
            <div className="grid md:grid-cols-2 gap-6 pt-6">
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-semibold">Program Outcomes (POs)</h4>
                        <AddOutcomeDialog type="PO" programId={selectedProgramId} />
                    </div>
                    <OutcomeTable outcomes={pos} type="PO" programId={selectedProgramId} />
                </div>
                 <div>
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-semibold">Program Specific Outcomes (PSOs)</h4>
                         <AddOutcomeDialog type="PSO" programId={selectedProgramId} />
                    </div>
                    <OutcomeTable outcomes={psos} type="PSO" programId={selectedProgramId} />
                </div>
            </div>
        )}
      </CardContent>
    </Card>
  )
}

function OutcomeTable({outcomes, type, programId}: {outcomes: any[] | null, type: 'PO' | 'PSO', programId: string}) {
    const collectionName = type === 'PO' ? 'programOutcomes' : 'programSpecificOutcomes';

    return (
        <Table>
            <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
            <TableBody>
                {!outcomes ? <TableRow><TableCell colSpan={3} className="text-center"><Loader className="mx-auto animate-spin"/></TableCell></TableRow> :
                 outcomes.map(o => (
                     <TableRow key={o.id}>
                         <TableCell className="font-medium">{o.code}</TableCell>
                         <TableCell>{o.text}</TableCell>
                         <TableCell className="text-right"><DeleteDialog collection={`programs/${programId}/${collectionName}`} docId={o.id} name={o.code}/></TableCell>
                     </TableRow>
                 ))}
            </TableBody>
        </Table>
    )
}

function AddProgramDialog() {
    const [open, setOpen] = React.useState(false);
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const form = useForm<{name: string}>({
        resolver: zodResolver(z.object({ name: z.string().min(1, "Program name is required") })),
        defaultValues: {
            name: ""
        }
    });

    const onSubmit = async (data: {name: string}) => {
        if (!firestore) return;
        try {
            await addDoc(collection(firestore, 'programs'), data);
            toast({title: "Program Added"});
            setOpen(false);
            form.reset({name: ''});
        } catch(e) {
            console.error(e);
            toast({variant: 'destructive', title: "Error adding program"});
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm"><PlusCircle className="mr-2"/> Add Program</Button></DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>Add New Program</DialogTitle></DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem><FormLabel>Program Name</FormLabel><FormControl><Input {...field} placeholder="e.g. B.Sc. Computer Science" /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <DialogFooter><Button type="submit" disabled={form.formState.isSubmitting}>Add Program</Button></DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

function AddOutcomeDialog({ type, programId }: { type: 'PO' | 'PSO', programId: string }) {
    const [open, setOpen] = React.useState(false);
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const collectionName = type === 'PO' ? 'programOutcomes' : 'programSpecificOutcomes';
    const form = useForm<{code: string, text: string}>({
        resolver: zodResolver(z.object({ 
            code: z.string().min(1, "Code is required"),
            text: z.string().min(1, "Description is required"),
        })),
        defaultValues: {
            code: "",
            text: ""
        }
    });

    const onSubmit = async (data: {code: string, text: string}) => {
        if (!firestore) return;
        try {
            await addDoc(collection(firestore, 'programs', programId, collectionName), data);
            toast({title: `${type} Added`});
            setOpen(false);
            form.reset({code: '', text: ''});
        } catch(e) {
            console.error(e);
            toast({variant: 'destructive', title: `Error adding ${type}`});
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="sm" variant="outline"><PlusCircle className="mr-2"/> Add {type}</Button></DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>Add New {type}</DialogTitle></DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="code" render={({ field }) => (
                            <FormItem><FormLabel>Code</FormLabel><FormControl><Input {...field} placeholder={`e.g. ${type}1`} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <FormField control={form.control} name="text" render={({ field }) => (
                            <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
                        )}/>
                        <DialogFooter><Button type="submit" disabled={form.formState.isSubmitting}>Add {type}</Button></DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

function DeleteDialog({ collection: collectionName, docId, name }: {collection: string, docId: string, name: string}) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    
    const handleDelete = async () => {
        if (!firestore) return;
        try {
            await deleteDoc(doc(firestore, collectionName, docId));
            toast({ title: 'Deleted', description: `${name} has been deleted.` });
        } catch(e) {
            console.error(e);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not delete item.' });
        }
    }

    return (
         <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive"/></Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>This will permanently delete "{name}". This action cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}

export default function ObeSettingsPage() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">OBE Settings</h1>
      </div>

      <Tabs defaultValue="programs">
        <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="programs">Programs & Outcomes</TabsTrigger>
            <TabsTrigger value="vision">Vision & Mission</TabsTrigger>
        </TabsList>
        <TabsContent value="programs" className="pt-4">
            <ProgramsOutcomesManagement />
        </TabsContent>
         <TabsContent value="vision" className="pt-4">
            <VisionMissionForm />
        </TabsContent>
      </Tabs>
    </>
  );
}
