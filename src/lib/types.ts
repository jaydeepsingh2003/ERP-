export type Application = {
  id: string;
  name: string;
  email: string;
  course: string;
  status: 'submitted' | 'in_review' | 'approved' | 'rejected';
  date: string;
  applicationText: string;
};

export type Student = {
  id: string;
  name: string;
  rollNumber: string;
};

export type Attendance = {
  studentId: string;
  status: 'present' | 'absent' | 'late';
};

export type Notification = {
  id: string;
  title: string;
  description: string;
  date: string;
  read: boolean;
  type: 'Admissions' | 'Attendance' | 'OBE' | 'General';
};

export type AuditLog = {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  details: string;
};
