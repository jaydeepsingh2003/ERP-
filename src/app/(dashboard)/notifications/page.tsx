
'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Bell, Check, Clock, AlertTriangle, PlusCircle, MoreHorizontal, Edit, Trash } from 'lucide-react';
import type { Notification } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useFirebase, useQuery, useMemoFirebase, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, orderBy, query, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { Loader } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
} from "@/components/ui/alert-dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ComboBox } from '@/components/ui/combobox';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { generatePersonalizedNotification } from '@/ai/flows/ai-personalized-notifications';


const notificationSchema = z.object({
  userId: z.string().min(1, 'Please select a user.'),
  type: z.enum(['General', 'Alert', 'Admissions', 'Attendance', 'OBE']),
  message: z.string().min(10, 'Message must be at least 10 characters long.'),
});

type NotificationFormValues = z.infer<typeof notificationSchema>;

function CreateNotificationDialog({ users, isLoadingUsers }: { users: any[], isLoadingUsers: boolean }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = React.useState(false);
    
    const form = useForm<NotificationFormValues>({
        resolver: zodResolver(notificationSchema),
        defaultValues: {
            userId: '',
            type: 'General',
            message: '',
        },
    });

    const userOptions = users.map(u => ({ value: u.uid, label: `${u.displayName} (${u.email})` }));

    const onSubmit = async (data: NotificationFormValues) => {
        if (!firestore) return;
        const targetUser = users.find(u => u.uid === data.userId);

        try {
             const notifPayload = {
                userId: data.userId,
                notificationType: data.type,
                userData: { preferences: 'push', name: targetUser?.displayName }, 
                eventData: {
                    message: data.message,
                },
            };

            const personalizedNotif = await generatePersonalizedNotification(notifPayload);

            const notificationsRef = collection(firestore, 'notifications');
            const notificationData = {
                to: data.userId,
                type: data.type,
                message: personalizedNotif.message, // Use AI-generated message
                read: false,
                createdAt: serverTimestamp(),
            };
            
            await addDoc(notificationsRef, notificationData);

            toast({ title: 'Notification Sent', description: 'The notification has been sent to the user.' });
            form.reset();
            setOpen(false);

        } catch (error) {
            console.error('Failed to send notification', error);
            const permissionError = new FirestorePermissionError({
                path: 'notifications',
                operation: 'create',
                requestResourceData: data,
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button><PlusCircle className="mr-2 h-4 w-4"/> Create Notification</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Create New Notification</DialogTitle>
                    <DialogDescription>Compose and send a notification to a specific user.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                         <FormField
                            control={form.control}
                            name="userId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Recipient</FormLabel>
                                    <FormControl>
                                        <ComboBox
                                            options={userOptions}
                                            value={field.value}
                                            onChange={field.onChange}
                                            placeholder="Select a user..."
                                            searchPlaceholder="Search users..."
                                            noResultsText="No users found."
                                            disabled={isLoadingUsers}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notification Type</FormLabel>
                                     <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a type" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="General">General</SelectItem>
                                            <SelectItem value="Alert">Alert</SelectItem>
                                            <SelectItem value="Admissions">Admissions</SelectItem>
                                            <SelectItem value="Attendance">Attendance</SelectItem>
                                            <SelectItem value="OBE">OBE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="message"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Message</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} placeholder="Enter the core message for the notification..."/>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <DialogFooter>
                             <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                             <Button type="submit" disabled={form.formState.isSubmitting}>
                                {form.formState.isSubmitting ? 'Sending...' : 'Send Notification'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}

function EditNotificationDialog({ notification, users, isLoadingUsers }: { notification: any, users: any[], isLoadingUsers: boolean }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();
    const [open, setOpen] = React.useState(false);
    
    const form = useForm<NotificationFormValues>({
        resolver: zodResolver(notificationSchema),
        defaultValues: {
            userId: notification.to,
            type: notification.type,
            message: notification.message,
        },
    });

    const userOptions = users.map(u => ({ value: u.uid, label: `${u.displayName} (${u.email})` }));

    const onSubmit = async (data: NotificationFormValues) => {
        if (!firestore) return;

        const notificationRef = doc(firestore, 'notifications', notification.id);
        const updatedData = {
            to: data.userId,
            type: data.type,
            message: data.message,
            updatedAt: serverTimestamp(),
        }

        try {
            await updateDoc(notificationRef, updatedData);
            toast({ title: 'Notification Updated', description: 'The notification has been updated.' });
            setOpen(false);
        } catch (error) {
            console.error('Failed to update notification', error);
            const permissionError = new FirestorePermissionError({
                path: notificationRef.path,
                operation: 'update',
                requestResourceData: updatedData,
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DropdownMenuItem onSelect={e => e.preventDefault()}>
                <DialogTrigger asChild>
                    <button className="w-full text-left flex items-center"><Edit className="mr-2"/> Edit</button>
                </DialogTrigger>
            </DropdownMenuItem>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Notification</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="userId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Recipient</FormLabel>
                                    <FormControl>
                                        <ComboBox
                                            options={userOptions}
                                            value={field.value}
                                            onChange={field.onChange}
                                            placeholder="Select a user..."
                                            searchPlaceholder="Search users..."
                                            noResultsText="No users found."
                                            disabled={isLoadingUsers}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Type</FormLabel>
                                     <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger><SelectValue /></SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="General">General</SelectItem>
                                            <SelectItem value="Alert">Alert</SelectItem>
                                            <SelectItem value="Admissions">Admissions</SelectItem>
                                            <SelectItem value="Attendance">Attendance</SelectItem>
                                            <SelectItem value="OBE">OBE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="message"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Message</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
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
    )
}

function DeleteNotificationDialog({ notification }: { notification: any }) {
    const { firestore } = useFirebase();
    const { toast } = useToast();

    const handleDelete = async () => {
        if (!firestore) return;
        const notificationRef = doc(firestore, 'notifications', notification.id);
        try {
            await deleteDoc(notificationRef);
            toast({ title: 'Notification Deleted', variant: 'destructive' });
        } catch (error) {
            console.error('Failed to delete notification', error);
            const permissionError = new FirestorePermissionError({
                path: notificationRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                 <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                    <Trash className="mr-2"/> Delete
                </DropdownMenuItem>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>This will permanently delete this notification. This action cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Yes, delete</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}


const typeIcon: { [key: string]: React.ElementType } = {
    Admissions: Bell,
    Attendance: Check,
    OBE: Bell,
    General: Bell,
    Alert: AlertTriangle,
}

const typeColor: { [key: string]: string } = {
    Admissions: 'bg-blue-500/10 text-blue-600',
    Attendance: 'bg-green-500/10 text-green-600',
    OBE: 'bg-purple-500/10 text-purple-600',
    General: 'bg-gray-500/10 text-gray-600',
    Alert: 'bg-yellow-500/10 text-yellow-600',
}

export default function NotificationsPage() {
  const { firestore } = useFirebase();

  const notificationsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'notifications'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: notifications, isLoading } = useQuery<Notification>(notificationsQuery);
  
  const usersQuery = useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]);
  const { data: users, isLoading: isLoadingUsers } = useQuery(usersQuery);


  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">Notifications</h1>
        <CreateNotificationDialog users={users || []} isLoadingUsers={isLoadingUsers} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Notifications Feed</CardTitle>
          <CardDescription>A live feed of all system and manually sent notifications.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {isLoading ? (
                <div className="flex items-center justify-center p-8"><Loader className="animate-spin" /></div>
            ) : !notifications || notifications.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">No notifications found.</div>
            ) : (
                notifications.map((notification) => {
                const Icon = typeIcon[notification.type] || Bell;
                return (
                    <div
                    key={notification.id}
                    className={cn(
                        'flex items-start gap-4 rounded-lg border p-4 transition-colors',
                        !notification.read && 'bg-muted/50'
                    )}
                    >
                    <div className={cn("rounded-full p-2 hidden sm:block", typeColor[notification.type])}>
                        <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <p className="font-semibold">{notification.message}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground mt-2">
                            <div className="flex items-center">
                                <Clock className="mr-1 h-3 w-3" />
                                {notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true }) : 'just now'}
                            </div>
                        <Badge variant="outline">{notification.type}</Badge>
                        <span className="font-mono text-xs">To: {notification.to.substring(0, 8)}...</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                         {!notification.read && <div className="h-2 w-2 rounded-full bg-primary" title="Unread"></div>}
                         <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <EditNotificationDialog notification={notification} users={users || []} isLoadingUsers={isLoadingUsers} />
                                <DropdownMenuSeparator />
                                <DeleteNotificationDialog notification={notification} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                    </div>
                );
                })
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
