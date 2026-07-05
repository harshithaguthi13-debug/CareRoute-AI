/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AcuityLevel = "low" | "medium" | "high" | "critical";
export type VisitStatus = "pending" | "ongoing" | "completed" | "delayed";

export interface Nurse {
  id: string;
  name: string;
  skills: string[];
  equipment: string[];
  shiftStart: string; // "HH:MM"
  shiftEnd: string;   // "HH:MM"
  baseLatitude: number;
  baseLongitude: number;
  active: boolean;
  color: string;
}

export interface Patient {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  acuityLevel: AcuityLevel;
  requiredSkills: string[];
  requiredEquipment: string[];
  notes: string;
  isUrgent: boolean; // Indicates if part of an emergency dispatch
  createdAt: string;
}

export interface Assignment {
  id: string;
  nurseId: string;
  patientId: string;
  sequence: number; // 0, 1, 2... order of visits
  estimatedArrivalTime: string; // "HH:MM"
  estimatedTravelTime: number;  // in minutes
  status: VisitStatus;
}

export interface AnalyticsSummary {
  totalNurses: number;
  activeNurses: number;
  totalPatients: number;
  completedVisits: number;
  pendingVisits: number;
  totalTravelMinutes: number;
  hoursSaved: number; // calculated optimization performance
  avgAcuityResponseTime: { [key in AcuityLevel]: number }; // in minutes
  nurseUtilization: { [nurseId: string]: number }; // percentage of shifts spent traveling/treating
}

export interface AnalyticsLog {
  id: string;
  timestamp: string;
  type: "optimization" | "emergency" | "status_change" | "nurse_update" | "patient_update";
  message: string;
  details?: string;
}
