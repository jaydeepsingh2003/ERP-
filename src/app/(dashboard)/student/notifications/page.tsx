
'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Bell, Check, Clock, AlertTriangle } from 'lucide-react';
import type { Notification } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useFirebase, useQuery, useMemoFirebase } from '@/firebase';
import { collection, orderBy, query, where, doc, updateDoc } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { Loader } from 'lucide-react';

const typeIcon: { [key: string]: React.ElementType } = {
    Admissions: Bell,
    Attendance: Check,
    OBE: Bell,
    General: Bell,
    Alert: AlertTriangle,
};

const typeColor: { [key: string]: string } = {
    Admissions: 'bg-blue-500/10 text-blue-600',
    Attendance: 'bg-green-500/10 text-green-600',
    OBE: 'bg-purple-500/10 text-purple-600',
    General: 'bg-gray-500/10 text-gray-600',
    Alert: 'bg-yellow-500/10 text-yellow-600',
};

export default function StudentNotificationsPage() {
  const { firestore, user } = useFirebase();

  const notificationsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'notifications'), 
        where('to', '==', user.uid),
        orderBy('createdAt', 'desc')
    );
  }, [firestore, user]);

  const { data: notifications, isLoading } = useQuery<Notification>(notificationsQuery);

  const handleMarkAsRead = async (notificationId: string) => {
    if (!firestore) return;
    const notifRef = doc(firestore, 'notifications', notificationId);
    try {
        await updateDoc(notifRef, { read: true });
    } catch (e) {
        console.error("Could not mark notification as read:", e);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold md:text-2xl">My Notifications</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>A feed of all your important alerts and updates.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {isLoading ? (
                <div className="flex items-center justify-center p-8"><Loader className="animate-spin" /></div>
            ) : !notifications || notifications.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">You have no notifications.</div>
            ) : (
                notifications.map((notification) => {
                const Icon = typeIcon[notification.type] || Bell;
                return (
                    <div
                    key={notification.id}
                    className={cn(
                        'flex items-start gap-4 rounded-lg border p-4 transition-colors cursor-pointer',
                        !notification.read && 'bg-muted/50 hover:bg-muted/80'
                    )}
                    onClick={() => !notification.read && handleMarkAsRead(notification.id)}
                    >
                    <div className={cn("rounded-full p-2", typeColor[notification.type])}>
                        <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <p className="font-semibold">{notification.message}</p>
                        <div className="flex items-center text-xs text-muted-foreground mt-2">
                        <Clock className="mr-1 h-3 w-3" />
                        {notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true }) : 'just now'}
                        <Badge variant="outline" className="ml-2">{notification.type}</Badge>
                        </div>
                    </div>
                    {!notification.read && <div className="h-2 w-2 rounded-full bg-primary mt-1.5 self-center" title="Unread"></div>}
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
