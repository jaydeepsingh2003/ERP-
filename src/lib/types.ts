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
  to: string;
  message: string;
  read: boolean;
  createdAt: any; // Using `any` for Firebase ServerTimestamp
  type: 'Admissions' | 'Attendance' | 'OBE' | 'General' | 'Alert';
};


export type AuditLog = {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  details: string;
};

export type Grade = {
    id: string;
    studentId: string;
    courseId: string;
    ia1?: number;
    ia2?: number;
    lab?: number;
}
