export interface MedicationReminder {
  id: string;
  medicationId: string;
  medicationName: string;
  dosage: string;
  time: string;
  days: string[];
  enabled: boolean;
}
