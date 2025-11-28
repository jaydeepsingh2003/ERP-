import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Bell, Check, Clock } from 'lucide-react';
import type { Notification } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const mockNotifications: Notification[] = [
  { id: '1', title: 'Application Approved', description: 'Your application for B.Sc. Computer Science has been approved.', date: '2 days ago', read: false, type: 'Admissions' },
  { id: '2', title: 'Low Attendance Alert', description: 'Your attendance in PH105 is below 75%.', date: '3 days ago', read: false, type: 'Attendance' },
  { id: '3', title: 'New Learning Path', description: 'An AI-powered learning path has been generated for you.', date: '5 days ago', read: true, type: 'OBE' },
  { id: '4', title: 'Exam Schedule Published', description: 'Final exam schedule for Fall 2024 is now available.', date: '1 week ago', read: true, type: 'General' },
  { id: '5', title: 'Application Pending', description: 'Your application for B.A. English is under review.', date: '1 week ago', read: true, type: 'Admissions' },
];

const typeIcon: { [key in Notification['type']]: React.ElementType } = {
    Admissions: Bell,
    Attendance: Check,
    OBE: Bell,
    General: Bell,
}

export default function NotificationsPage() {
  return (
    <>
      <div className="flex items-center">
        <h1 className="text-lg font-semibold md:text-2xl">Notifications</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Your Updates</CardTitle>
          <CardDescription>Recent notifications and alerts.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockNotifications.map((notification) => {
              const Icon = typeIcon[notification.type];
              return (
                <div
                  key={notification.id}
                  className={cn(
                    'flex items-start gap-4 rounded-lg border p-4 transition-colors',
                    !notification.read && 'bg-muted/50'
                  )}
                >
                  <div className={cn("rounded-full bg-primary/10 p-2", !notification.read && "bg-primary text-primary-foreground")}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">{notification.title}</p>
                    <p className="text-sm text-muted-foreground">{notification.description}</p>
                    <div className="flex items-center text-xs text-muted-foreground mt-2">
                      <Clock className="mr-1 h-3 w-3" />
                      {notification.date}
                       <Badge variant="outline" className="ml-2">{notification.type}</Badge>
                    </div>
                  </div>
                  {!notification.read && <div className="h-2 w-2 rounded-full bg-primary mt-1.5"></div>}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
