export interface Appointment {
  id: string;
  doctorName: string;
  patientName?: string | null;
  specialty: string;
  date: Date | string;
  time: string;
  doctorAvatar?: string;
  type: 'consultation' | 'follow-up' | 'checkup' | 'emergency' | string;
  status: 'pending' | 'accepted' | 'rejected' | 'upcoming' | 'completed' | 'cancelled';
  location: string;
  notes?: string;
}

export interface TestReport {
  id: string;
  testName: string;
  testType: 'lab' | 'diagnostic' | 'scan' | 'blood' | 'urine' | 'x-ray' | 'mri' | 'ct' | string;
  date: Date | string;
  doctorName: string;
  clinic: string;
  status: 'completed' | 'pending' | 'in-progress' | 'reviewed';
  results?: string;
  fileUrl?: string;
  normalRange?: string;
  value?: string;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  prescribedBy: string;
  startDate: Date | string;
  endDate?: Date | string;
  instructions: string;
  reminderTimes: string[];
  taken: boolean;
  sideEffects?: string[];
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  rating: number;
  experience: string;
  location: string;
  availability: string;
  consultationFee: number;
  profileImage?: string;
  avatar?: string;
  languages: string[];
}

export interface TreatmentPlan {
  id: string;
  title: string;
  description: string;
  startDate: Date | string;
  endDate?: Date | string;
  progress: number;
  milestones: Milestone[];
  prescribedBy: string;
}

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  dueDate: Date | string;
  completed: boolean;
  completedDate?: Date;
}

export interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  action: () => void;
}