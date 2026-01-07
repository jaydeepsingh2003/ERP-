
'use client'

import Link from "next/link";
import {
  Bell,
  CheckSquare,
  FileText,
  GraduationCap,
  History,
  Home,
  LineChart,
  Package,
  Package2,
  Settings,
  ShoppingCart,
  Target,
  Users,
  CalendarCog,
  LayoutDashboard,
  BookOpen,
  User,
  ClipboardPenLine,
  ShieldAlert,
  ClipboardCheck,
  SearchCode,
  Building,
  GitPullRequest,
  CalendarClock,
  Calendar as CalendarIcon,
  BookCopy,
  Bot,
  Menu,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { UserNav } from "@/components/user-nav";
import { Chatbot } from "@/components/chatbot";
import { useUser, useFirestore, useDoc, useMemoFirebase } from "@/firebase";
import { doc } from 'firebase/firestore';
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";

const adminNavItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/admissions", icon: FileText, label: "Admissions" },
    { href: "/courses", icon: BookOpen, label: "Courses" },
    { href: "/rooms", icon: Building, label: "Rooms" },
    { href: "/faculty", icon: Users, label: "Faculty" },
    { href: "/students/enrollments", icon: Users, label: "Student Enrollments" },
    { href: "/attendance", icon: CheckSquare, label: "Attendance Analytics" },
    { href: "/attendance/anomaly-detection", icon: ShieldAlert, label: "Anomaly Detection" },
    { href: "/obe", icon: Target, label: "OBE Analytics" },
    { href: "/obe-settings", icon: Settings, label: "OBE Settings" },
    { href: "/curriculum-analysis", icon: SearchCode, label: "Curriculum Analysis" },
    { href: "/block-allocation", icon: CalendarCog, label: "Block Allocation" },
    { href: "/timetable", icon: CalendarIcon, label: "Timetable" },
    { href: "/timetable-requests", icon: GitPullRequest, label: "Timetable Requests" },
    { href: "/timetable/generation", icon: Bot, label: "Timetable Generation" },
    { href: "/notifications", icon: Bell, label: "Notifications" },
];

const studentNavItems = [
    { href: "/student/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/student/courses", icon: BookOpen, label: "My Courses" },
    { href: "/student/attendance", icon: CheckSquare, label: "My Attendance" },
    { href: "/student/obe", icon: Target, label: "OBE" },
    { href: "/student/my-grades", icon: GraduationCap, label: "My Grades" },
    { href: "/student/block-allocation", icon: CalendarCog, label: "My Schedule" },
    { href: "/student/profile", icon: User, label: "My Profile" },
];

const facultyNavItems = [
    { href: "/faculty/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/faculty/courses", icon: BookOpen, label: "My Courses" },
    { href: "/faculty/attendance", icon: CheckSquare, label: "Manage Attendance" },
    { href: "/faculty/timetable-requests", icon: CalendarClock, label: "Timetable Requests" },
    { href: "/faculty/block-allocation", icon: CalendarCog, label: "My Schedule" },
    { href: "/faculty/assessments", icon: ClipboardCheck, label: "Assessments" },
    { href: "/faculty/assignment-generation", icon: ClipboardPenLine, label: "AI Assignment Generator" },
    { href: "/faculty/gradebook", icon: BookCopy, label: "Gradebook" },
    { href: "/faculty/obe", icon: Target, label: "OBE Dashboard" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { user, isUserLoading } = useUser();
    const router = useRouter();
    const firestore = useFirestore();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: userData, isLoading: isUserDocLoading } = useDoc<{ role: string }>(userDocRef);

    const [navItems, setNavItems] = useState(adminNavItems);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.push('/auth/login');
        }
    }, [user, isUserLoading, router]);
    
    useEffect(() => {
        if (userData) {
            if (userData.role === 'student') {
                setNavItems(studentNavItems);
            } else if (userData.role === 'faculty') {
                setNavItems(facultyNavItems);
            } else if (userData.role === 'super') {
                setNavItems(adminNavItems);
            } else {
               // Default fallback for any other roles or if role is not set
               setNavItems(adminNavItems);
            }
        }
    }, [userData]);


    if (isUserLoading || isUserDocLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <p>Loading...</p>
            </div>
        );
    }
    
    if (!user) {
        return null;
    }

    return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Logo />
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
               {navItems.map(item => (
                <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                        pathname === item.href && "bg-muted text-primary"
                    )}
                >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                    
                </Link>
              ))}
            </nav>
          </div>
            <div className="mt-auto p-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Need Help?</CardTitle>
                    <CardDescription>
                        Our AI assistant is here to help you with any questions.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                     <Chatbot />
                  </CardContent>
                </Card>
              </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0">
                <div className="flex h-14 items-center border-b px-4">
                    <Link href="/" className="flex items-center gap-2 font-semibold">
                        <Logo/>
                    </Link>
                </div>
                <ScrollArea className="flex-1">
                    <nav className="grid gap-2 text-lg font-medium p-4">
                        {navItems.map(item => (
                            <SheetClose asChild key={item.href}>
                                <Link
                                    href={item.href}
                                    className={cn(
                                        "flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground",
                                        pathname === item.href && "bg-muted text-foreground"
                                    )}
                                >
                                    <item.icon className="h-5 w-5" />
                                    {item.label}
                                </Link>
                            </SheetClose>
                        ))}
                    </nav>
                </ScrollArea>
               <div className="mt-auto p-4 border-t">
                <Card>
                  <CardHeader>
                    <CardTitle>Need Help?</CardTitle>
                    <CardDescription>
                        Our AI assistant is here to help you with any questions.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                     <Chatbot />
                  </CardContent>
                </Card>
              </div>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            {/* Can be used for breadcrumbs or search */}
          </div>
          <UserNav />
          <Chatbot />
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          {children}
        </main>
      </div>
    </div>
    )
}
