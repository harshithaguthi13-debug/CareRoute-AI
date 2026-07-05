/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Nurse, Patient } from "../types";

export const DEFAULT_NURSES: Nurse[] = [
  {
    id: "N1",
    name: "Sarah Jenkins, RN",
    skills: ["Wound Care", "IV Infusion", "Eldercare"],
    equipment: ["IV Kit", "Oxygen Monitor", "Wound Dressing Kit"],
    shiftStart: "08:00",
    shiftEnd: "16:00",
    baseLatitude: 40.7150,
    baseLongitude: -74.0100,
    active: true,
    color: "#3b82f6" // blue
  },
  {
    id: "N2",
    name: "Marcus Chen, NP",
    skills: ["Ventilator Support", "Palliative Care", "IV Infusion"],
    equipment: ["Ventilator Calibration Suite", "IV Kit"],
    shiftStart: "09:00",
    shiftEnd: "17:00",
    baseLatitude: 40.7450,
    baseLongitude: -73.9850,
    active: true,
    color: "#10b981" // green
  },
  {
    id: "N3",
    name: "Elena Rostova, LPN",
    skills: ["Eldercare", "Wound Care", "Dementia Care"],
    equipment: ["Wound Dressing Kit", "Mobility Harness"],
    shiftStart: "07:00",
    shiftEnd: "15:00",
    baseLatitude: 40.7820,
    baseLongitude: -73.9550,
    active: true,
    color: "#8b5cf6" // purple
  },
  {
    id: "N4",
    name: "David Kim, RN",
    skills: ["IV Infusion", "Pediatric Care", "Eldercare"],
    equipment: ["IV Kit", "Pediatric Pulse-Ox"],
    shiftStart: "08:30",
    shiftEnd: "16:30",
    baseLatitude: 40.7300,
    baseLongitude: -74.0350,
    active: true,
    color: "#f59e0b" // amber
  }
];

export const DEFAULT_PATIENTS: Patient[] = [
  {
    id: "P1",
    name: "Arthur Pendelton",
    address: "350 West 42nd St, Midtown",
    latitude: 40.7580,
    longitude: -73.9920,
    acuityLevel: "critical",
    requiredSkills: ["Eldercare", "IV Infusion"],
    requiredEquipment: ["IV Kit"],
    notes: "Requires morning diabetic chemotherapy IV infusion. History of unstable diabetic hypoglycemic episodes.",
    isUrgent: false,
    createdAt: new Date(Date.now() - 36000000).toISOString()
  },
  {
    id: "P2",
    name: "Clara Higgins",
    address: "890 Park Ave, Upper East Side",
    latitude: 40.7810,
    longitude: -73.9580,
    acuityLevel: "high",
    requiredSkills: ["Wound Care", "Dementia Care"],
    requiredEquipment: ["Wound Dressing Kit"],
    notes: "Complex post-surgical abdominal wound care. Patient has advanced Alzheimer's; keep environment extremely quiet.",
    isUrgent: false,
    createdAt: new Date(Date.now() - 32000000).toISOString()
  },
  {
    id: "P3",
    name: "Benjamin Patel",
    address: "125 Barclay St, Tribeca",
    latitude: 40.7140,
    longitude: -74.0110,
    acuityLevel: "medium",
    requiredSkills: ["IV Infusion"],
    requiredEquipment: ["IV Kit"],
    notes: "Post-operative antibiotic infusion therapy following knee arthroplasty. Monitor for peripheral swelling.",
    isUrgent: false,
    createdAt: new Date(Date.now() - 28000000).toISOString()
  },
  {
    id: "P4",
    name: "Sophia Martinez",
    address: "560 Riverside Dr, Morningside",
    latitude: 40.8120,
    longitude: -73.9630,
    acuityLevel: "medium",
    requiredSkills: ["Pediatric Care"],
    requiredEquipment: ["Pediatric Pulse-Ox"],
    notes: "Age 9. Moderate asthma flair recovery. Conduct continuous pulse-oxygen check and ensure nebulizer routine review.",
    isUrgent: false,
    createdAt: new Date(Date.now() - 24000000).toISOString()
  },
  {
    id: "P5",
    name: "George Henderson",
    address: "154 Christopher St, West Village",
    latitude: 40.7330,
    longitude: -74.0070,
    acuityLevel: "low",
    requiredSkills: ["Eldercare"],
    requiredEquipment: ["Mobility Harness"],
    notes: "Post-stroke mobility rebuild training. Walk support required. Friendly and highly cooperative.",
    isUrgent: false,
    createdAt: new Date(Date.now() - 20000000).toISOString()
  },
  {
    id: "P6",
    name: "Marilyn Monroe",
    address: "74 Broad St, Financial District",
    latitude: 40.7040,
    longitude: -74.0110,
    acuityLevel: "high",
    requiredSkills: ["Ventilator Support"],
    requiredEquipment: ["Ventilator Calibration Suite"],
    notes: "Respiratory outpatient requiring adjustment of home oxygen concentrator & CPAP pressure configurations.",
    isUrgent: false,
    createdAt: new Date(Date.now() - 16000000).toISOString()
  }
];

export const ALL_SKILLS = [
  "Wound Care",
  "IV Infusion",
  "Eldercare",
  "Ventilator Support",
  "Palliative Care",
  "Dementia Care",
  "Pediatric Care"
];

export const ALL_EQUIPMENT = [
  "IV Kit",
  "Oxygen Monitor",
  "Wound Dressing Kit",
  "Ventilator Calibration Suite",
  "Mobility Harness",
  "Pediatric Pulse-Ox"
];
