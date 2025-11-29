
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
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
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Loader, PlusCircle, MoreHorizontal, Edit, Trash } from 'lucide-react';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';

const roomSchema = z.object({
  location: z.string().min(1, 'Location is required'),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  features: z.string().optional(), // Stored as a comma-separated string in the form
});

type RoomFormValues = z.infer<typeof roomSchema>;

function RoomFormFields({ control }: { control: any }) {
  return (
    <>
      <FormField
        control={control}
        name="location"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Location</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Building A, Room 101" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="capacity"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Capacity</FormLabel>
            <FormControl>
              <Input type="number" min="1" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="features"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Features</FormLabel>
            <FormControl>
              <Textarea placeholder="e.g., projector, whiteboard, computer lab" {...field} />
            </FormControl>
             <FormDescription>
              Enter a comma-separated list of features.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}

function AddRoomDialog() {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      location: '',
      capacity: 10,
      features: '',
    },
  });

  const onSubmit: SubmitHandler<RoomFormValues> = async (data) => {
    if (!firestore) return;

    const roomData = { 
        ...data,
        features: data.features ? data.features.split(',').map(f => f.trim()) : [],
        createdAt: serverTimestamp() 
    };
    
    const roomsRef = collection(firestore, 'rooms');
    addDoc(roomsRef, roomData).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: roomsRef.path,
            operation: 'create',
            requestResourceData: roomData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });
    toast({ title: 'Room Added', description: `${data.location} has been created.` });
    form.reset();
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" /> Add New Room
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Room</DialogTitle>
          <DialogDescription>Fill in the details for the new room.</DialogDescription>
        </DialogHeader>
         <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <RoomFormFields control={form.control} />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Adding...' : 'Add Room'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EditRoomDialog({ room }: { room: any }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);

  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
        ...room,
        features: room.features ? room.features.join(', ') : '',
    },
  });

  const onSubmit: SubmitHandler<RoomFormValues> = async (data) => {
    if (!firestore) return;

    const roomRef = doc(firestore, 'rooms', room.id);
    const updatedData = { 
        ...data, 
        features: data.features ? data.features.split(',').map(f => f.trim()) : [],
        updatedAt: serverTimestamp() 
    };

    updateDoc(roomRef, updatedData).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: roomRef.path,
            operation: 'update',
            requestResourceData: updatedData,
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    toast({ title: 'Room Updated', description: `${data.location} has been updated.` });
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
         <DialogTrigger asChild>
            <button className="w-full text-left flex items-center">
                <Edit className="mr-2 h-4 w-4" />
                Edit
            </button>
        </DialogTrigger>
      </DropdownMenuItem>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Room</DialogTitle>
          <DialogDescription>Update the details for {room.location}.</DialogDescription>
        </DialogHeader>
         <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <RoomFormFields control={form.control} />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteRoomDialog({ room }: { room: any }) {
  const { firestore } = useFirebase();
  const { toast } = useToast();

  const handleDelete = () => {
    if (!firestore) return;
    const roomRef = doc(firestore, 'rooms', room.id);
    
    deleteDoc(roomRef).catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: roomRef.path,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
    });

    toast({
        variant: "destructive",
        title: "Room Deleted",
        description: `${room.location} has been permanently deleted.`
    });
  };
  
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <DropdownMenuItem
          onSelect={(e) => e.preventDefault()}
          className="text-destructive focus:bg-destructive/10 focus:text-destructive"
        >
          <Trash className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the room
            "{room.location}".
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive hover:bg-destructive/90"
          >
            Yes, delete room
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}


function RoomRow({ room }: { room: any }) {
    return (
        <TableRow>
            <TableCell className="font-medium">{room.location}</TableCell>
            <TableCell>{room.capacity}</TableCell>
            <TableCell>{room.features?.join(', ')}</TableCell>
            <TableCell className="text-right">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <EditRoomDialog room={room} />
                        <DeleteRoomDialog room={room} />
                    </DropdownMenuContent>
                </DropdownMenu>
            </TableCell>
        </TableRow>
    );
}

export default function RoomsPage() {
  const { firestore } = useFirebase();

  const roomsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'rooms');
  }, [firestore]);

  const { data: rooms, isLoading: isLoadingRooms } = useQuery(roomsQuery);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Room Management</h1>
        <AddRoomDialog />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>All Rooms</CardTitle>
          <CardDescription>
            A list of all available rooms on campus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Location</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Features</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingRooms ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center">
                    <Loader className="mx-auto animate-spin" />
                  </TableCell>
                </TableRow>
              ) : !rooms || rooms.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center">
                    No rooms found. Add a new room to get started.
                  </TableCell>
                </TableRow>
              ) : (
                rooms.map((room) => (
                  <RoomRow key={room.id} room={room} />
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
    
