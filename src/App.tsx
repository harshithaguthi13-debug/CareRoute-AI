/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Nurse, Patient, Assignment, AnalyticsLog, AcuityLevel } from "./types";
import { DEFAULT_NURSES, DEFAULT_PATIENTS, ALL_SKILLS, ALL_EQUIPMENT } from "./data/defaults";
import { runScheduleOptimization, generateAnalyticsSummary } from "./utils/optimizer";
import MapContainer from "./components/MapContainer";
import RealTimeAnalytics from "./components/RealTimeAnalytics";
import { 
  Activity, 
  Map as MapIcon, 
  Users, 
  Check, 
  Plus, 
  Trash2, 
  AlertCircle, 
  Sparkles, 
  RefreshCw, 
  ShieldAlert, 
  CheckCircle2, 
  Power, 
  HeartPulse, 
  PlusCircle, 
  TrendingUp, 
  ArrowRight,
  Database,
  BriefcaseMedical,
  FolderHeart,
  LogIn,
  LogOut,
  UserPlus,
  Home,
  Shield,
  Lock,
  Award,
  Clock
} from "lucide-react";

export default function App() {
  // --- STATE ---
  const [nurses, setNurses] = useState<Nurse[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [logs, setLogs] = useState<AnalyticsLog[]>([]);
  const [selectedNurseId, setSelectedNurseId] = useState<string | null>(null);
  const [completedVisitIds, setCompletedVisitIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"map" | "analytics" | "nurses" | "patients">("map");

  // --- AUTHENTICATION & MULTI-PAGE ROUTING STATE ---
  const [currentView, setCurrentView] = useState<"home" | "admin" | "login" | "register">("home");
  const [registeredUsers, setRegisteredUsers] = useState<{ email: string; name: string; password: string; role: string }[]>([]);
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string; role: string } | null>(null);

  // Form states for login/register
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState("Admin");
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState(false);

  // Time Savings Simulator Slider State
  const [calcVisits, setCalcVisits] = useState(25);
  const [calcTimePerVisit, setCalcTimePerVisit] = useState(30);

  // Real-world configuration & Simulation playback states
  const [trafficCondition, setTrafficCondition] = useState<"normal" | "heavy" | "rush_hour" | "stormy">("normal");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationStep, setSimulationStep] = useState(0);
  const [activeSimulationLog, setActiveSimulationLog] = useState<string | null>(null);
  const [activeMapLayer, setActiveMapLayer] = useState<"default" | "congestion" | "skills">("default");

  const applyVisitStatuses = (asgs: Assignment[], completedIds: string[]) => {
    return asgs.map(asg => ({
      ...asg,
      status: completedIds.includes(asg.id) ? ("completed" as const) : asg.status
    }));
  };
  
  // Custom AI / Briefing State
  const [briefing, setBriefing] = useState<string>("");
  const [loadingBriefing, setLoadingBriefing] = useState<boolean>(false);
  const [briefingSource, setBriefingSource] = useState<string>("");
  const [criticalNotification, setCriticalNotification] = useState<string | null>(null);

  // Forms Collapsed Toggles
  const [showAddNurse, setShowAddNurse] = useState(false);
  const [showAddPatient, setShowAddPatient] = useState(false);

  // Form Field State: Nurse
  const [newNurseName, setNewNurseName] = useState("");
  const [newNurseSkills, setNewNurseSkills] = useState<string[]>([]);
  const [newNurseEquipment, setNewNurseEquipment] = useState<string[]>([]);
  const [newNurseShift, setNewNurseShift] = useState({ start: "08:00", end: "16:00" });
  const [newNurseBase, setNewNurseBase] = useState({ lat: 40.7500, lon: -73.9900 });

  // Form Field State: Patient
  const [newPatName, setNewPatName] = useState("");
  const [newPatAddress, setNewPatAddress] = useState("");
  const [newPatAcuity, setNewPatAcuity] = useState<AcuityLevel>("medium");
  const [newPatSkills, setNewPatSkills] = useState<string[]>([]);
  const [newPatEquipment, setNewPatEquipment] = useState<string[]>([]);
  const [newPatNotes, setNewPatNotes] = useState("");
  const [newPatBase, setNewPatBase] = useState({ lat: 40.7400, lon: -73.9800 });

  // Search & Filter State
  const [nurseSearch, setNurseSearch] = useState("");
  const [nurseSkillFilter, setNurseSkillFilter] = useState("");
  const [nurseStatusFilter, setNurseStatusFilter] = useState("all");

  const [patientSearch, setPatientSearch] = useState("");
  const [patientAcuityFilter, setPatientAcuityFilter] = useState("all");
  const [patientUrgentFilter, setPatientUrgentFilter] = useState("all");

  // --- PERSISTENCE: OFFLINE ACCESSIBILITY ---
  useEffect(() => {
    // Sync Users & Init Auth
    const cachedUsers = localStorage.getItem("careroute_registered_users");
    let loadedUsers = [];
    if (cachedUsers) {
      try {
        loadedUsers = JSON.parse(cachedUsers);
      } catch (e) {
        console.warn("Failed to load registered users", e);
      }
    }
    if (!loadedUsers || loadedUsers.length === 0) {
      loadedUsers = [
        {
          email: "admin@careroute.ai",
          name: "Regional Dispatch Director",
          password: "admin",
          role: "Admin"
        }
      ];
      localStorage.setItem("careroute_registered_users", JSON.stringify(loadedUsers));
    }
    setRegisteredUsers(loadedUsers);

    const cachedUser = localStorage.getItem("careroute_current_user");
    if (cachedUser) {
      try {
        setCurrentUser(JSON.parse(cachedUser));
      } catch (e) {
        console.warn("Failed to parse current user", e);
      }
    }

    // Attempt local retrieval (fallback to default clinical data sets)
    const cachedNurses = localStorage.getItem("careroute_nurses");
    const cachedPatients = localStorage.getItem("careroute_patients");
    const cachedLogs = localStorage.getItem("careroute_logs");
    const cachedCompleted = localStorage.getItem("careroute_completed_visits");

    let loadedNurses = DEFAULT_NURSES;
    let loadedPatients = DEFAULT_PATIENTS;
    let loadedCompleted: string[] = [];
    let loadedLogs: AnalyticsLog[] = [
      {
        id: "log_init",
        timestamp: new Date(Date.now() - 36000000).toISOString(),
        type: "status_change",
        message: "CareRoute AI clinical synchronization engine fully booted."
      }
    ];

    if (cachedNurses) {
      try {
        loadedNurses = JSON.parse(cachedNurses);
      } catch (e) {
        console.warn("Nurses cache load failed", e);
      }
    }
    if (cachedPatients) {
      try {
        loadedPatients = JSON.parse(cachedPatients);
      } catch (e) {
        console.warn("Patients cache load failed", e);
      }
    }
    if (cachedLogs) {
      try {
        loadedLogs = JSON.parse(cachedLogs);
      } catch (e) {
        console.warn("Logs cache load failed", e);
      }
    }
    if (cachedCompleted) {
      try {
        loadedCompleted = JSON.parse(cachedCompleted);
      } catch (e) {
        console.warn("Completed visits cache load failed", e);
      }
    }

    setNurses(loadedNurses);
    setPatients(loadedPatients);
    setLogs(loadedLogs);
    setCompletedVisitIds(loadedCompleted);

    // Initial operational scheduling compilation
    const run = runScheduleOptimization(loadedNurses, loadedPatients, false, "normal");
    const updatedAssignments = applyVisitStatuses(run.assignments, loadedCompleted);
    setAssignments(updatedAssignments);
    
    // Auto trigger initial briefing request on mount
    triggerGeminiBriefing(loadedNurses, loadedPatients, updatedAssignments);
  }, []);

  // Sync back to local storage on key dataset transitions
  const syncAndOptimize = (
    updatedNurses: Nurse[],
    updatedPatients: Patient[],
    newLogs?: AnalyticsLog[],
    nextCompletedIds?: string[]
  ) => {
    const activeCompletedIds = nextCompletedIds !== undefined ? nextCompletedIds : completedVisitIds;
    localStorage.setItem("careroute_nurses", JSON.stringify(updatedNurses));
    localStorage.setItem("careroute_patients", JSON.stringify(updatedPatients));
    setNurses(updatedNurses);
    setPatients(updatedPatients);

    if (newLogs) {
      localStorage.setItem("careroute_logs", JSON.stringify(newLogs));
      setLogs(newLogs);
    } else {
      newLogs = logs;
    }

    // Recalculating allocations
    const run = runScheduleOptimization(updatedNurses, updatedPatients, false, trafficCondition);
    const updatedAssignments = applyVisitStatuses(run.assignments, activeCompletedIds);
    setAssignments(updatedAssignments);

    // Dynamic prompt update briefing if running live
    triggerGeminiBriefing(updatedNurses, updatedPatients, updatedAssignments);
  };

  // Helper trigger Logger
  const addLog = (
    type: "optimization" | "emergency" | "status_change" | "nurse_update" | "patient_update",
    message: string,
    details?: string
  ): AnalyticsLog[] => {
    const freshLog: AnalyticsLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      type,
      message,
      details
    };
    const updated = [...logs, freshLog];
    localStorage.setItem("careroute_logs", JSON.stringify(updated));
    setLogs(updated);
    return updated;
  };

  // --- AUTHENTICATION HANDLERS ---
  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError("");
    setRegSuccess(false);

    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setRegError("Please fill out all registration fields.");
      return;
    }

    const emailLower = regEmail.toLowerCase().trim();
    const emailExists = registeredUsers.some(u => u.email.toLowerCase() === emailLower);
    if (emailExists) {
      setRegError("An account with this email address is already registered.");
      return;
    }

    const newUser = {
      name: regName.trim(),
      email: emailLower,
      password: regPassword,
      role: regRole
    };

    const nextUsers = [...registeredUsers, newUser];
    setRegisteredUsers(nextUsers);
    localStorage.setItem("careroute_registered_users", JSON.stringify(nextUsers));
    
    // Clear registration fields
    setRegName("");
    setRegEmail("");
    setRegPassword("");
    setRegSuccess(true);
    
    addLog("status_change", `New Care Worker account registered successfully: ${newUser.name} (${newUser.role}).`);

    // Auto navigate to login phase with pre-filled state after short delay or instantly
    setTimeout(() => {
      setLoginEmail(newUser.email);
      setCurrentView("login");
      setRegSuccess(false);
    }, 1500);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please provide both email credentials and passwords.");
      return;
    }

    const emailLower = loginEmail.toLowerCase().trim();
    const match = registeredUsers.find(u => u.email.toLowerCase() === emailLower && u.password === loginPassword);
    
    if (match) {
      const activeSession = {
        name: match.name,
        email: match.email,
        role: match.role
      };
      setCurrentUser(activeSession);
      localStorage.setItem("careroute_current_user", JSON.stringify(activeSession));
      
      // Reset form variables
      setLoginEmail("");
      setLoginPassword("");
      
      // Flash notifications or routing
      addLog("status_change", `Authorized session opened for ${match.name} with role: ${match.role}.`);
      
      // Admin users enter dispatch panel immediately, others view home screen
      if (match.role === "Admin") {
        setCurrentView("admin");
      } else {
        setCurrentView("home");
      }
    } else {
      setLoginError("Credentails verification failed. Invalid email address or incorrect password.");
    }
  };

  const handleLogout = () => {
    if (currentUser) {
      addLog("status_change", `Session terminated safely for ${currentUser.name}.`);
    }
    setCurrentUser(null);
    localStorage.removeItem("careroute_current_user");
    setCurrentView("home");
    // Also reset selected personnel details in view
    setSelectedNurseId(null);
  };

  const handleBypassGuestSession = () => {
    const guestSession = {
      name: "Guest Dispatch Controller",
      email: "guest@careroute.ai",
      role: "Admin"
    };
    setCurrentUser(guestSession);
    localStorage.setItem("careroute_current_user", JSON.stringify(guestSession));
    addLog("status_change", "Temporary authorized guest session activated successfully.");
    setCurrentView("admin");
  };

  // --- DYNAMIC AI INSIGHTS ---
  const triggerGeminiBriefing = async (
    currentNurses: Nurse[],
    currentPatients: Patient[],
    currentAssignments: Assignment[]
  ) => {
    setLoadingBriefing(true);
    try {
      const response = await fetch("/api/gemini/briefing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nurses: currentNurses,
          patients: currentPatients,
          assignments: currentAssignments
        })
      });

      const data = await response.json();
      if (data.briefing) {
        setBriefing(data.briefing);
        setBriefingSource(data.source === "gemini-3.5-flash" ? "Live Gemini AI Model Insight" : "Local Predictive Sync Node");
      }
    } catch (err: any) {
      console.warn("Briefing error:", err);
      setBriefing("Unable to sync AI coordinator node online. Local telemetry routing is active.");
    } finally {
      setLoadingBriefing(false);
    }
  };

  // Generate current calculated stats
  const analyticsSummary = generateAnalyticsSummary(nurses, patients, assignments);

  // --- INTERACTIONS & HANDLERS ---

  const toggleVisitCompleted = (assignmentId: string) => {
    const isCompleted = completedVisitIds.includes(assignmentId);
    let nextCompletedIds: string[];
    if (isCompleted) {
      nextCompletedIds = completedVisitIds.filter((id) => id !== assignmentId);
    } else {
      nextCompletedIds = [...completedVisitIds, assignmentId];
    }
    setCompletedVisitIds(nextCompletedIds);
    localStorage.setItem("careroute_completed_visits", JSON.stringify(nextCompletedIds));

    // Log this action
    const asg = assignments.find((a) => a.id === assignmentId);
    const patientName = patients.find((p) => p.id === asg?.patientId)?.name || "Unknown Patient";
    const nurseName = nurses.find((n) => n.id === asg?.nurseId)?.name || "Unknown Nurse";
    
    const logMsg = isCompleted 
      ? `Visit for outpatient ${patientName} by ${nurseName} restored to PENDING.`
      : `Visit for outpatient ${patientName} by ${nurseName} marked COMPLETED successfully.`;

    const nextLogs = addLog("status_change", logMsg);
    syncAndOptimize(nurses, patients, nextLogs, nextCompletedIds);
  };

  // Update drag coordinates on MapContainer
  const handleUpdatePatientCoords = (patientId: string, lat: number, lon: number) => {
    const updatedPatients = patients.map((pat) => {
      if (pat.id === patientId) {
        return { ...pat, latitude: lat, longitude: lon };
      }
      return pat;
    });

    // To prevent infinite loop/overload, we save coordinates quietly then triggers compilation
    setPatients(updatedPatients);
    localStorage.setItem("careroute_patients", JSON.stringify(updatedPatients));
    
    // Debounced simulation calculations
    const run = runScheduleOptimization(nurses, updatedPatients, false, trafficCondition);
    setAssignments(run.assignments);
  };

  // Trigger Urgent emergency dispatch testing
  const triggerEmergencyAlarm = () => {
    // Generate an unstable patient node needing emergency support
    const id = `P_EMG_${Date.now()}`;
    const targetAcuities: AcuityLevel[] = ["critical", "high"];
    const names = ["James Vance", "Evelyn Sterling", "Officer Briggs", "Abigail Diaz"];
    const addresses = ["620 Canal St, West Side", "95 Delancey St, Lower East Side", "330 West 23rd St, Chelsea", "1100 York Ave, Yorkville"];
    const lats = [40.7220, 40.7180, 40.7440, 40.7720];
    const lons = [-74.0090, -73.9870, -73.9990, -73.9510];

    const picker = Math.floor(Math.random() * names.length);
    const emgPatient: Patient = {
      id,
      name: `🔴 [ALARM] ${names[picker]}`,
      address: addresses[picker],
      latitude: lats[picker],
      longitude: lons[picker],
      acuityLevel: "critical",
      requiredSkills: ["IV Infusion"],
      requiredEquipment: ["IV Kit"],
      notes: "EMERGENCY CALL: Uncontrolled tachycardic incident. Immediate IV catheter clearance required.",
      isUrgent: true,
      createdAt: new Date().toISOString()
    };

    const nextPatients = [emgPatient, ...patients];
    const nextLogs = addLog(
      "emergency",
      `CRITICAL EMERGENY: Triage Alarm registered for outpatient ${names[picker]}.`,
      `Dispatch request generated automatically at grid: [${lats[picker]}, ${lons[picker]}]`
    );

    setCriticalNotification(`${names[picker]} admitted as Critical. Routing algorithms recalibrated all caregiver paths instantly.`);
    syncAndOptimize(nurses, nextPatients, nextLogs);
    setActiveTab("map");

    // Close notification alert in 7 seconds
    setTimeout(() => {
      setCriticalNotification(null);
    }, 7000);
  };

  // Change individual Nurse Activation
  const toggleNurseActive = (id: string) => {
    const updated = nurses.map((n) => {
      if (n.id === id) {
        const nextState = !n.active;
        addLog(
          "nurse_update",
          `Nurse ${n.name} set to ${nextState ? "Active" : "Inactive"}.`,
          `Rerouting active visits sequence.`
        );
        return { ...n, active: nextState };
      }
      return n;
    });
    syncAndOptimize(updated, patients);
  };

  // Add a Nurse worker
  const handleAddNurseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNurseName.trim()) return;

    const id = `N_${Date.now()}`;
    const colors = ["#ef4444", "#3b82f6", "#10b981", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6"];
    const color = colors[nurses.length % colors.length];

    const nurse: Nurse = {
      id,
      name: newNurseName,
      skills: newNurseSkills,
      equipment: newNurseEquipment,
      shiftStart: newNurseShift.start,
      shiftEnd: newNurseShift.end,
      baseLatitude: newNurseBase.lat,
      baseLongitude: newNurseBase.lon,
      active: true,
      color
    };

    const nextNurses = [...nurses, nurse];
    const nextLogs = addLog("nurse_update", `Nurse ${newNurseName} added to dispatch cluster roster.`);
    syncAndOptimize(nextNurses, patients, nextLogs);

    // Reset Form
    setNewNurseName("");
    setNewNurseSkills([]);
    setNewNurseEquipment([]);
    setShowAddNurse(false);
  };

  // Add an Outpatient
  const handleAddPatientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatName.trim() || !newPatAddress.trim()) return;

    const id = `P_${Date.now()}`;
    const patient: Patient = {
      id,
      name: newPatName,
      address: newPatAddress,
      latitude: newPatBase.lat,
      longitude: newPatBase.lon,
      acuityLevel: newPatAcuity,
      requiredSkills: newPatSkills,
      requiredEquipment: newPatEquipment,
      notes: newPatNotes || "No notes documented.",
      isUrgent: false,
      createdAt: new Date().toISOString()
    };

    const nextPatients = [...patients, patient];
    const nextLogs = addLog("patient_update", `Outpatient card compiled and saved for ${newPatName}.`);
    syncAndOptimize(nurses, nextPatients, nextLogs);

    // Reset Form
    setNewPatName("");
    setNewPatAddress("");
    setNewPatAcuity("medium");
    setNewPatSkills([]);
    setNewPatEquipment([]);
    setNewPatNotes("");
    setShowAddPatient(false);
  };

  // Delete Patient
  const handleDeletePatient = (id: string, name: string) => {
    const nextPatients = patients.filter((p) => p.id !== id);
    const nextLogs = addLog("patient_update", `Outpatient ${name} discharged from scheduling cycle.`);
    syncAndOptimize(nurses, nextPatients, nextLogs);
  };

  // Reset database back to defaults
  const handleHardReset = () => {
    localStorage.removeItem("careroute_nurses");
    localStorage.removeItem("careroute_patients");
    localStorage.removeItem("careroute_logs");
    localStorage.removeItem("careroute_registered_users");
    localStorage.removeItem("careroute_current_user");
    localStorage.removeItem("careroute_completed_visits");
    
    const defaultUsers = [
      {
        email: "admin@careroute.ai",
        name: "Regional Dispatch Director",
        password: "admin",
        role: "Admin"
      }
    ];

    setRegisteredUsers(defaultUsers);
    setCurrentUser(null);
    setCompletedVisitIds([]);
    setCurrentView("home");
    
    const nextLogs: AnalyticsLog[] = [{
      id: `log_reset_${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: "status_change",
      message: "Dispatcher system cache and clinical registration data reset to pristine clinical factory variables."
    }];

    setNurses(DEFAULT_NURSES);
    setPatients(DEFAULT_PATIENTS);
    setLogs(nextLogs);

    const run = runScheduleOptimization(DEFAULT_NURSES, DEFAULT_PATIENTS);
    setAssignments(run.assignments);
    triggerGeminiBriefing(DEFAULT_NURSES, DEFAULT_PATIENTS, run.assignments);
  };

  // Specific helper to clear ONLY user registration data and hold other parameters safe
  const handleClearRegisterDataOnly = () => {
    localStorage.removeItem("careroute_registered_users");
    localStorage.removeItem("careroute_current_user");
    
    const defaultUsers = [
      {
        email: "admin@careroute.ai",
        name: "Regional Dispatch Director",
        password: "admin",
        role: "Admin"
      }
    ];

    setRegisteredUsers(defaultUsers);
    setCurrentUser(null);
    setRegSuccess(false);
    setRegError("");
    setLoginError("");

    addLog("status_change", "Manual override activated: Cleaned clinical care registration table and restored default credentials.");
  };

  // Trigger recalibration of routes when traffic metrics change
  useEffect(() => {
    if (nurses.length > 0) {
      const run = runScheduleOptimization(nurses, patients, false, trafficCondition);
      const updatedAssignments = applyVisitStatuses(run.assignments, completedVisitIds);
      setAssignments(updatedAssignments);
      
      const speedVal = trafficCondition === "normal" ? 30 : trafficCondition === "heavy" ? 20 : trafficCondition === "rush_hour" ? 12 : 16;
      addLog(
        "optimization",
        `Weather & Traffic metrics updated to ${trafficCondition.toUpperCase()}. Recalibrating dispatch sequence.`,
        `Average transit speed configured at ${speedVal} km/h.`
      );
      
      triggerGeminiBriefing(nurses, patients, updatedAssignments);
    }
  }, [trafficCondition]);

  // Live Simulation Playback Game Loop
  // Synchronize refs for robust rendering-independent simulation timing loops
  const simStateRef = useRef({
    isSimulating,
    simulationStep,
    assignments,
    patients,
    nurses,
    completedVisitIds
  });

  useEffect(() => {
    simStateRef.current = {
      isSimulating,
      simulationStep,
      assignments,
      patients,
      nurses,
      completedVisitIds
    };
  });

  useEffect(() => {
    if (!isSimulating) {
      return;
    }

    // Set an interval to run every 3.8 seconds without reset-flicker
    const interval = setInterval(() => {
      const { 
        simulationStep: currentStep, 
        assignments: currentAsgs, 
        patients: currentPats, 
        nurses: currentNurs, 
        completedVisitIds: currentCompleted 
      } = simStateRef.current;

      const sortedAssignments = [...currentAsgs].sort((a, b) => {
        if (a.nurseId !== b.nurseId) return a.nurseId.localeCompare(b.nurseId);
        return a.sequence - b.sequence;
      });

      if (sortedAssignments.length === 0) {
        setIsSimulating(false);
        return;
      }

      if (currentStep >= sortedAssignments.length) {
        setIsSimulating(false);
        setActiveSimulationLog("🎉 Real-time Dispatch Run completed! All outpatients visited successfully.");
        addLog("status_change", "Simulated dispatch sequence ended. All personnel returned safely to base stations.");
        return;
      }

      const activeAsg = sortedAssignments[currentStep];
      const targetPat = currentPats.find(p => p.id === activeAsg.patientId);
      const activeNurse = currentNurs.find(n => n.id === activeAsg.nurseId);

      if (targetPat && activeNurse) {
        // Complete this visit
        const assignmentId = activeAsg.id;
        if (!currentCompleted.includes(assignmentId)) {
          const nextCompleted = [...currentCompleted, assignmentId];
          setCompletedVisitIds(nextCompleted);
          localStorage.setItem("careroute_completed_visits", JSON.stringify(nextCompleted));
          
          setAssignments(prev => prev.map(a => a.id === assignmentId ? { ...a, status: "completed" as const } : a));
        }

        const simMessage = `📍 [SIMULATION] Nurse ${activeNurse.name} checked in at ${targetPat.name}'s address (${targetPat.address}).`;
        setActiveSimulationLog(simMessage);
        addLog("optimization", simMessage, `Time: ${activeAsg.estimatedArrivalTime}. Travel Duration: ${activeAsg.estimatedTravelTime} mins.`);
      }

      setSimulationStep(prev => prev + 1);
    }, 3800);

    return () => clearInterval(interval);
  }, [isSimulating]);

  const handleStartSimulation = () => {
    if (assignments.length === 0) {
      alert("No active assignments calculated to simulate. Ensure nurses and patients are active.");
      return;
    }
    setCompletedVisitIds([]);
    localStorage.setItem("careroute_completed_visits", JSON.stringify([]));
    
    setAssignments(prev => prev.map(a => ({ ...a, status: a.status === "completed" ? "pending" : a.status })));
    setSimulationStep(0);
    setIsSimulating(true);
    setActiveSimulationLog("🚦 Live Dispatch Simulator Commenced: Dispatching clinicians from primary care clinics...");
    addLog("status_change", "Live Dispatch Playback initiated. Tracking team progress on Map.");
  };

  const handleStopSimulation = () => {
    setIsSimulating(false);
    setActiveSimulationLog(null);
    addLog("status_change", "Live Dispatch Simulation stopped by administrator control.");
  };

  return (
    <div className="min-h-screen bg-[#0F1115] flex flex-col font-sans text-[#E0E2E6] leading-normal selection:bg-[#3B82F6] selection:text-white" id="main-root">
      
      {/* Dynamic Global Critical Alert notification */}
      {criticalNotification && (
        <div className="bg-rose-600 text-white font-semibold flex items-center justify-between px-6 py-3.5 shadow-md animate-bounce z-50">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-white animate-pulse" />
            <span className="text-sm tracking-tight">{criticalNotification}</span>
          </div>
          <button 
            onClick={() => setCriticalNotification(null)} 
            className="text-xs backdrop-blur bg-white/20 hover:bg-white/35 font-mono px-2 py-1 rounded"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* Main Top Header Navigation */}
      <header className="bg-[#111419] border-b border-[#262A31] shrink-0 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => setCurrentView("home")}>
            <div className="w-10 h-10 bg-[#3B82F6] rounded-xl flex items-center justify-center text-white shadow-md shadow-blue-900/30 transition-transform hover:rotate-6">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg text-[#E0E2E6] tracking-tight leading-none">CareRoute AI</span>
                <span className="text-[10px] font-mono tracking-widest bg-[#1F242D] border border-[#262A31] px-1.5 py-0.5 rounded text-gray-400 font-bold uppercase">
                  V1.5
                </span>
              </div>
              <p className="text-[10px] text-gray-500 font-mono uppercase tracking-wider mt-1">
                Triage Scheduling Dispatch Optimizer
              </p>
            </div>
          </div>

          {/* Navigation Bar Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCurrentView("home")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold tracking-tight transition-all cursor-pointer ${
                currentView === "home"
                  ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31]"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Home Portal</span>
            </button>

            <button
              onClick={() => {
                if (!currentUser) {
                  setCurrentView("admin");
                } else {
                  setCurrentView("admin");
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold tracking-tight transition-all cursor-pointer ${
                currentView === "admin"
                  ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31]"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Admin Console</span>
            </button>

            <div className="w-px h-6 bg-[#262A31] mx-1" />

            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="hidden lg:flex flex-col items-end text-right">
                  <span className="text-[11px] font-bold text-gray-300">{currentUser.name}</span>
                  <span className="text-[9px] font-mono font-bold text-blue-400 uppercase tracking-widest">{currentUser.role}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 bg-rose-950/20 hover:bg-rose-950/40 border border-rose-900/30 text-rose-400 hover:text-rose-300 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer"
                  title="Sign Out Session"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentView("login")}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    currentView === "login"
                      ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31]"
                      : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </button>
                <button
                  onClick={() => setCurrentView("register")}
                  className={`flex items-center gap-1.5 bg-[#3B82F6] hover:bg-blue-500 text-white px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-900/20 ${
                    currentView === "register" ? "ring-2 ring-blue-400 ring-offset-2 ring-offset-[#0F1115]" : ""
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Register</span>
                </button>
              </div>
            )}
            
            <button
              onClick={handleHardReset}
              className="text-[10px] font-mono bg-red-950/10 hover:bg-red-950/30 text-red-400 hover:text-red-300 border border-red-900/20 px-2 py-2 rounded transition-colors ml-1"
              title="Reset Cache Database"
            >
              Reset Cache
            </button>
          </div>

        </div>
      </header>

      {/* Primary Layout Block */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col gap-6" id="applet-primary-layout">
        
        {/* ========================================= */}
        {/* VIEW 1: HOME PORTAL PAGE                  */}
        {/* ========================================= */}
        {currentView === "home" && (
          <div className="flex flex-col gap-10 animate-fade-in" id="home-portal-view">
            
            {/* Elegant Hero Banner with Gradient Glows */}
            <div className="relative py-12 md:py-20 px-8 rounded-3xl overflow-hidden bg-gradient-to-br from-[#171B24] to-[#0E1116] border border-[#262A31] shadow-2xl">
              {/* Decorative Glow Dots */}
              <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-blue-500/10 blur-[100px] pointer-events-none" />
              <div className="absolute -bottom-10 -left-10 w-80 h-80 rounded-full bg-emerald-500/5 blur-[80px] pointer-events-none" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none" />

              <div className="relative z-10 max-w-3xl space-y-6">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-extrabold font-mono uppercase tracking-wider bg-blue-950/40 text-[#3B82F6] border border-blue-900/30">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  Clinical Resource Optimizer Platform
                </span>
                
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                  Intelligent Field Routing & <br />
                  <span className="bg-gradient-to-r from-[#3B82F6] to-emerald-400 bg-clip-text text-transparent">Clinical Dispatch Optimization</span>
                </h1>
                
                <p className="text-sm md:text-base text-gray-400 leading-relaxed max-w-2xl">
                  CareRoute AI is a clinical operational intelligence suite designed to solves complex traveling-therapist and outpatient home treatment scheduling challenges. It matches real-time nurse credentials, shifts, and equipment constraints with patients' acuity demands.
                </p>

                <div className="flex flex-wrap gap-4 pt-3">
                  {currentUser ? (
                    <button
                      onClick={() => setCurrentView("admin")}
                      className="bg-[#3B82F6] hover:bg-blue-500 text-white font-extrabold text-xs px-6 py-4 rounded-xl shadow-lg shadow-blue-950/20 flex items-center gap-2 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <span>Enter Dispatch Console (Admin)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => setCurrentView("login")}
                        className="bg-[#3B82F6] hover:bg-blue-500 text-white font-extrabold text-xs px-6 py-4 rounded-xl shadow-lg shadow-blue-950/20 flex items-center gap-2 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <span>Sign In to Access Dashboard</span>
                        <LogIn className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={handleBypassGuestSession}
                        className="bg-[#1F242D] hover:bg-[#252C37] text-gray-300 font-extrabold text-xs px-6 py-4 rounded-xl border border-[#262A31] transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <span>Launch Guest Demo Session</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Platform Live Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="bg-[#16191E] p-6 rounded-2xl border border-[#262A31] shadow-md hover:border-gray-700 transition-all">
                <p className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest mb-1">Nursing Personnel</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#E0E2E6]">{nurses.length}</span>
                  <span className="text-xs text-blue-400 font-semibold">{nurses.filter(n => n.active).length} deployed</span>
                </div>
                <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-blue-400" />
                  <span>Clinical roster synced offline</span>
                </div>
              </div>

              <div className="bg-[#16191E] p-6 rounded-2xl border border-[#262A31] shadow-md hover:border-gray-700 transition-all">
                <p className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest mb-1">Active Outpatients</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#E0E2E6]">{patients.length}</span>
                  <span className="text-xs text-rose-400 font-semibold">
                    {patients.filter(p => p.acuityLevel === "critical").length} critical
                  </span>
                </div>
                <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
                  <BriefcaseMedical className="w-3.5 h-3.5 text-rose-400" />
                  <span>Interactive geographic census</span>
                </div>
              </div>

              <div className="bg-[#16191E] p-6 rounded-2xl border border-[#262A31] shadow-md hover:border-gray-700 transition-all">
                <p className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest mb-1">Calculated Route Status</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-[#E0E2E6]">{assignments.length}</span>
                  <span className="text-xs text-emerald-400 font-semibold">Visits Scheduled</span>
                </div>
                <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
                  <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Sequence orders established</span>
                </div>
              </div>

              <div className="bg-[#16191E] p-6 rounded-2xl border border-[#262A31] shadow-md hover:border-gray-700 transition-all">
                <p className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest mb-1">Operational Shift Repurpose</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent font-black">
                    84.2%
                  </span>
                  <span className="text-xs text-emerald-400 font-semibold">Efficiency Gain</span>
                </div>
                <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Repurposed dispatch overhead</span>
                </div>
              </div>

            </div>

            {/* Core Capabilities Breakdown (Bento Grid Style) */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest">Platform Core Architecture Capabilities</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                <div className="p-6 bg-[#16191E]/60 rounded-2xl border border-[#262A31] space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-950/40 text-blue-400 border border-blue-900/40 flex items-center justify-center">
                    <MapIcon className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-gray-200">Dynamic Geolocation Routing</h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Interactive mapping that utilizes direct routing vectors to order outpatient stops by travel distance metrics, preventing unnecessary backtracking.
                  </p>
                </div>

                <div className="p-6 bg-[#16191E]/60 rounded-2xl border border-[#262A31] space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-gray-200">Strict Certification Audits</h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Ensures that only nurses holding specific active certificates (such as Wound Care, IV Therapy, or Pediatric specialization) are rostered to match treatments.
                  </p>
                </div>

                <div className="p-6 bg-[#16191E]/60 rounded-2xl border border-[#262A31] space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-950/40 text-purple-400 border border-purple-900/40 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-gray-200">AI-Powered Shift Briefings</h4>
                  <p className="text-[12px] text-gray-400 leading-relaxed">
                    Integrates with the Gemini API to formulate smart clinical summaries, instantly warning coordinators of shift limit overruns, missing equipment, or risks.
                  </p>
                </div>

              </div>
            </div>

            {/* Interactive Scheduling Benefits Calculator Slider */}
            <div className="p-8 bg-gradient-to-r from-[#16191E] to-[#111419] rounded-2xl border border-[#262A31] space-y-6">
              <div>
                <span className="text-[10px] font-mono text-emerald-400 font-extrabold uppercase">Interactive ROI Sandbox</span>
                <h3 className="text-xl font-bold text-gray-200 mt-1">Manual Coordinator Routing vs CareRoute AI Simulator</h3>
                <p className="text-xs text-gray-400 leading-relaxed mt-1">
                  Compare how much labor and overhead your administrative team saves annually by replacing handbook planning calendars with automated clinical heuristic routing.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
                <div className="space-y-6">
                  {/* Slider 1 */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-300">Daily Registered Home Visits:</span>
                      <span className="text-blue-400 font-mono font-bold">{calcVisits} patients</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="100"
                      step="5"
                      value={calcVisits}
                      onChange={(e) => setCalcVisits(parseInt(e.target.value))}
                      className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#1F242D] rounded-lg border-none focus:outline-none"
                    />
                    <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                      <span>5 Visits</span>
                      <span>50 Visits</span>
                      <span>100 Visits</span>
                    </div>
                  </div>

                  {/* Slider 2 */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-300">Manual Planning Time Per Route:</span>
                      <span className="text-blue-400 font-mono font-bold">{calcTimePerVisit} minutes</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="120"
                      step="5"
                      value={calcTimePerVisit}
                      onChange={(e) => setCalcTimePerVisit(parseInt(e.target.value))}
                      className="w-full accent-blue-500 cursor-pointer h-1.5 bg-[#1F242D] rounded-lg border-none focus:outline-none"
                    />
                    <div className="flex justify-between text-[9px] text-gray-500 font-mono">
                      <span>10 mins</span>
                      <span>60 mins</span>
                      <span>120 mins</span>
                    </div>
                  </div>
                </div>

                <div className="bg-[#0F1115] p-6 rounded-xl border border-[#262A31] flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="text-[10px] font-mono tracking-widest text-[#3B82F6] font-bold uppercase">Dynamic Savings Report</div>
                    
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">Monthly Manual Planning Overhead:</span>
                      <span className="text-gray-300 font-mono">{Math.round((calcVisits * calcTimePerVisit * 4.3) / 60)} Hours</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">CareRoute AI Computation Time:</span>
                      <span className="text-emerald-400 font-mono font-bold">&lt; 2 Seconds</span>
                    </div>

                    <div className="border-t border-[#262A31] pt-3 flex justify-between items-baseline">
                      <span className="text-xs font-semibold text-gray-400">Monthly Hours Reclaimed:</span>
                      <span className="text-2xl font-black text-emerald-400 font-mono">
                        {Math.max(0, Math.round(((calcVisits * calcTimePerVisit * 4.3) / 60) - 0.05))} hrs
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 p-3.5 bg-emerald-950/10 border border-emerald-900/30 rounded-lg text-[11px] text-emerald-400 leading-relaxed">
                    <strong>Annual Clinician Impact:</strong> Reclaims approximately <strong>{Math.max(0, Math.round(((calcVisits * calcTimePerVisit * 4.3) / 60) - 0.05) * 12)} working hours</strong> per year, equivalent to repurposing <strong>${Math.max(0, Math.round(((calcVisits * calcTimePerVisit * 4.3) / 60) - 0.05) * 12 * 45).toLocaleString()}</strong> in administrator salary cost back into patient care!
                  </div>
                </div>

              </div>
            </div>

            {/* Stepper Workflow section */}
            <div className="space-y-6">
              <div className="text-center">
                <span className="text-[10px] font-mono text-blue-400 font-bold uppercase tracking-widest">Procedural Workflow</span>
                <h3 className="text-lg font-bold text-gray-300 mt-1">Four Steps to Zero Planning Overhead</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-xs">
                
                <div className="p-4 bg-[#16191E] border border-[#262A31] rounded-xl flex flex-col gap-2">
                  <div className="w-6 h-6 rounded bg-[#1F242D] border border-[#262A31] flex items-center justify-center font-bold font-mono text-[#3B82F6]">1</div>
                  <h4 className="font-bold text-gray-200">Admit Outpatients</h4>
                  <p className="text-gray-400 font-mono leading-relaxed text-[11px]">Compile outpatient acuity level needs, geocodes, notes, and specific clinical certifications.</p>
                </div>

                <div className="p-4 bg-[#16191E] border border-[#262A31] rounded-xl flex flex-col gap-2">
                  <div className="w-6 h-6 rounded bg-[#1F242D] border border-[#262A31] flex items-center justify-center font-bold font-mono text-[#3B82F6]">2</div>
                  <h4 className="font-bold text-gray-200">Align Competencies</h4>
                  <p className="text-gray-400 font-mono leading-relaxed text-[11px]">System maps registered certificates and active work shift hours associated with active nurses.</p>
                </div>

                <div className="p-4 bg-[#16191E] border border-[#262A31] rounded-xl flex flex-col gap-2">
                  <div className="w-6 h-6 rounded bg-[#1F242D] border border-[#262A31] flex items-center justify-center font-bold font-mono text-[#3B82F6]">3</div>
                  <h4 className="font-bold text-gray-200">Surgical Routing</h4>
                  <p className="text-gray-400 font-mono leading-relaxed text-[11px]">Optimized sequence schedules populate based on spatial location coordinates to bypass traffic corridors.</p>
                </div>

                <div className="p-4 bg-[#16191E] border border-[#262A31] rounded-xl flex flex-col gap-2">
                  <div className="w-6 h-6 rounded bg-[#1F242D] border border-[#262A31] flex items-center justify-center font-bold font-mono text-[#3B82F6]">4</div>
                  <h4 className="font-bold text-gray-200">Gemini Intelligence</h4>
                  <p className="text-gray-400 font-mono leading-relaxed text-[11px]">Interactive summaries highlight key risks and operational anomalies before staff commence their routes.</p>
                </div>

              </div>

              {/* Call To Action Block */}
              <div className="p-6 bg-gradient-to-r from-blue-950/25 to-transparent border border-blue-900/20 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <h4 className="font-bold text-gray-200">Ready to examine the dispatch matrix?</h4>
                  <p className="text-xs text-gray-400 leading-relaxed">Access the Dispatch Console as an clinical administrator to configure rosters and route emergency alarms.</p>
                </div>
                <button
                  onClick={() => {
                    if (currentUser) {
                      setCurrentView("admin");
                    } else {
                      setCurrentView("admin"); // This takes them to lockdown with Guest Bypass option!
                    }
                  }}
                  className="bg-[#3B82F6] hover:bg-blue-500 text-white font-bold text-xs px-5 py-3 rounded-xl flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Launch Operational Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ========================================= */}
        {/* VIEW 2: LOGIN COMPONENT PAGE              */}
        {/* ========================================= */}
        {currentView === "login" && (
          <div className="max-w-md w-full mx-auto my-10 bg-[#16191E] border border-[#262A31] rounded-2xl p-8 shadow-2xl relative overflow-hidden animate-fade-in" id="login-portal-section">
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#3B82F6]/5 blur-[40px] pointer-events-none" />
            
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-blue-950/40 border border-blue-900/40 rounded-xl flex items-center justify-center text-[#3B82F6] mx-auto mb-3">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">Clinical Staff Authentication</h2>
              <p className="text-xs text-gray-400 mt-1">Please log in to manage field assignments and credentials</p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 bg-rose-950/30 border border-rose-900/40 text-rose-400 rounded-lg text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-400 font-mono uppercase tracking-wider block">Clinical Portal Email</label>
                <input
                  type="email"
                  placeholder="name@careroute.ai"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#262A31] p-3 text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-400 font-mono uppercase tracking-wider block">Authorized Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#262A31] p-3 text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-600"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#3B82F6] hover:bg-blue-500 text-white font-bold p-3 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs mt-2"
              >
                <span>Open Authorized Session</span>
                <LogIn className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-[#262A31] pt-4 text-center space-y-4">
              <p className="text-xs text-gray-400 select-none">
                Don't hold an active care account?{" "}
                <button
                  onClick={() => {
                    setLoginError("");
                    setCurrentView("register");
                  }}
                  className="text-[#3B82F6] hover:underline font-bold"
                >
                  Register Now
                </button>
              </p>

              {/* Sandbox Quick Access Bypass Box */}
              <div className="bg-[#1F242D]/50 border border-[#262A31] p-4 rounded-xl text-left text-[11px] font-mono leading-relaxed text-gray-400 relative">
                <span className="text-[#3B82F6] font-bold block mb-1 uppercase tracking-wider text-[9px]">Demo Deployment Kit:</span>
                <p>
                  To test immediately, enter clinical credentials:<br />
                  👤 Email: <span className="text-gray-200 font-semibold select-all">admin@careroute.ai</span><br />
                  🔑 Password: <span className="text-gray-200 font-semibold select-all">admin</span>
                </p>
                <div className="border-t border-[#262A31] my-2 pt-2 text-center">
                  <button
                    onClick={handleBypassGuestSession}
                    className="text-[#3B82F6] hover:text-[#3B82F6]/80 text-[10px] uppercase font-extrabold flex items-center gap-1 mx-auto"
                  >
                    <span>Instant Login as Guest Administrator</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================= */}
        {/* VIEW 3: REGISTER COMPONENT PAGE           */}
        {/* ========================================= */}
        {currentView === "register" && (
          <div className="max-w-md w-full mx-auto my-10 bg-[#16191E] border border-[#262A31] rounded-2xl p-8 shadow-2xl relative overflow-hidden animate-fade-in" id="register-portal-section">
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-emerald-500/5 blur-[40px] pointer-events-none" />
            
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-emerald-950/40 border border-emerald-950/40 rounded-xl flex items-center justify-center text-[#10B981] mx-auto mb-3">
                <UserPlus className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">Clinical Register Form</h2>
              <p className="text-xs text-gray-400 mt-1">Register a new clinical profile to join the CareRoute schedule framework</p>
            </div>

            {regError && (
              <div className="mb-4 p-3 bg-rose-950/30 border border-rose-900/40 text-rose-400 rounded-lg text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{regError}</span>
              </div>
            )}

            {regSuccess && (
              <div className="mb-4 p-3 bg-emerald-950/30 border border-emerald-900/40 text-emerald-400 rounded-lg text-xs flex items-center gap-2 animate-pulse">
                <CheckCircle2 className="w-4 h-4" />
                <span>Registration completed! Forwarding to workspace logon...</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-400 font-mono uppercase tracking-wider block">Full Legal Name</label>
                <input
                  type="text"
                  placeholder="Nurse Practitioner Jane Doe"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#262A31] p-3 text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-400 font-mono uppercase tracking-wider block">Work Email Address</label>
                <input
                  type="email"
                  placeholder="jane.doe@careroute.ai"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#262A31] p-3 text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-400 font-mono uppercase tracking-wider block">Account Secure Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#262A31] p-3 text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-400 font-mono uppercase tracking-wider block">Designated Work Role</label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value)}
                  className="w-full bg-[#0F1115] border border-[#262A31] p-3 text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none cursor-pointer"
                >
                  <option value="Admin">Clinical Dispatcher / Regional Admin</option>
                  <option value="Care Worker">On-Field Registered Nurse</option>
                  <option value="Care Coordinator">Staff Operations Coordinator</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-[#3B82F6] hover:bg-blue-500 text-white font-bold p-3 rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs mt-2"
                disabled={regSuccess}
              >
                <span>Save New Account Credentials</span>
                <UserPlus className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-[#262A31] pt-4 text-center space-y-4">
              <p className="text-xs text-gray-400 select-none">
                Already registered in our clinic rosters?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setRegError("");
                    setCurrentView("login");
                  }}
                  className="text-[#3B82F6] hover:underline font-bold cursor-pointer"
                >
                  Go to Sign In
                </button>
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClearRegisterDataOnly}
                  className="text-[10px] font-mono tracking-wider font-semibold text-rose-450 hover:text-rose-400 border border-rose-950/40 bg-rose-950/15 hover:bg-rose-950/25 px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                >
                  Clear Registration Data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================= */}
        {/* VIEW 4: PROTECTED ADMIN DASHBOARD GATE    */}
        {/* ========================================= */}
        {currentView === "admin" && (
          !currentUser ? (
            <div className="max-w-xl w-full mx-auto my-12 bg-[#16191E] border border-[#262A31] rounded-2xl p-8 text-center shadow-2xl relative overflow-hidden animate-fade-in" id="lockdown-display">
              <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-rose-600/5 blur-[40px] pointer-events-none" />
              
              <div className="w-16 h-16 bg-rose-950/40 border border-rose-900/40 text-rose-400 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Shield className="w-7 h-7" />
              </div>

              <span className="text-[10px] font-mono font-bold text-rose-500 uppercase tracking-widest border border-rose-900/40 bg-rose-950/20 px-2.5 py-1 rounded">
                Access Denied Protocol
              </span>

              <h2 className="text-2xl font-black text-white mt-4 tracking-tight">Authentication Required</h2>
              
              <p className="text-xs text-gray-400 leading-relaxed mt-2.5 max-w-md mx-auto">
                CareRoute AI protects on-field dispatch directories, nurse shift lists, and outpatient geolocation indexes under clinical privacy guidelines. Security credentials are required to manipulate core assets.
              </p>

              <div className="p-4 bg-[#111419] border border-[#262A31] rounded-xl text-left my-6 space-y-2 mt-5">
                <span className="text-[9px] font-mono uppercase text-gray-500 tracking-wider block font-bold">Authorized Session Benefits:</span>
                <ul className="text-xs text-gray-300 space-y-1.5 list-disc pl-4 font-mono leading-relaxed">
                  <li>Trigger mock outpatient emergency dispatch simulations</li>
                  <li>Realign geocoded outpatient coordinates dynamically</li>
                  <li>Add and decommission registered nurses on roster</li>
                  <li>Inquire real-time routing summaries from Gemini</li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch justify-center">
                <button
                  onClick={() => setCurrentView("login")}
                  className="bg-[#3B82F6] hover:bg-blue-500 text-white font-bold p-3 px-6 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Authenticate Session</span>
                </button>
                <button
                  onClick={handleBypassGuestSession}
                  className="bg-[#262A31] hover:bg-[#343a44] text-gray-300 font-bold p-3 px-6 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors border border-gray-700"
                >
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Activate Guest Bypass (Demo)</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Urgent Triage Control Core Panel */}
              <div className="bg-gradient-to-r from-[#16191E] to-[#1F242D] border border-[#262A31] p-6 rounded-2xl text-white shadow-xl flex flex-col md:flex-row items-center md:justify-between gap-6 relative overflow-hidden">
          {/* Grid ambient highlight */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

          <div className="space-y-1.5 max-w-xl z-10">
            <div className="flex items-center gap-2 text-rose-400 text-xs font-bold font-mono tracking-wider uppercase">
              <ShieldAlert className="w-4 h-4 animate-bounce" />
              <span>Emergency Mock Dispatcher Control</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[#E0E2E6]">
              Dynamic Triage Trigger & Skill Matching
            </h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              Trigger a mock outpatient emergency from Care City's outer limits. The optimizer automatically checks nurse certifications, shift boundaries, and recalculates paths dynamically matching travel distance parameters.
            </p>
          </div>

          <div className="flex gap-3 shrink-0 z-10 w-full md:w-auto justify-end">
            <button
              onClick={triggerEmergencyAlarm}
              className="bg-rose-600 hover:bg-rose-500 font-semibold px-4.5 py-3 rounded-xl shadow-lg shadow-rose-950/20 text-xs flex items-center gap-2 transition-all hover:scale-103 shrink-0 w-full md:w-auto justify-center cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              Simulate Emergency Alarm
            </button>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <nav className="flex items-center justify-between border-b border-[#262A31] pb-2">
          <div className="flex items-center gap-1.5 bg-[#16191E] border border-[#262A31] p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("map")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg transition-all ${
                activeTab === "map"
                  ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31] shadow-md"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <MapIcon className="w-4.5 h-4.5" />
              Operational Dispatcher Map
              {patients.filter(p => p.isUrgent).length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-ping" />
              )}
            </button>

            <button
              onClick={() => setActiveTab("analytics")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg transition-all ${
                activeTab === "analytics"
                  ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31] shadow-md"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <Activity className="w-4.5 h-4.5" />
              Triage Analytics Ticker
              <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-full bg-blue-950/40 border border-blue-900/50 text-[#3B82F6]">
                {analyticsSummary.hoursSaved}H Saved
              </span>
            </button>

            <button
              onClick={() => setActiveTab("nurses")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg transition-all ${
                activeTab === "nurses"
                  ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31] shadow-md"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <Users className="w-4.5 h-4.5" />
              Nursing Roster
              <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-full bg-blue-950/40 border border-blue-900/50 text-[#3B82F6]">
                {nurses.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("patients")}
              className={`flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg transition-all ${
                activeTab === "patients"
                  ? "bg-[#1F242D] text-[#3B82F6] border border-[#262A31] shadow-md"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              <BriefcaseMedical className="w-4.5 h-4.5" />
              Outpatient Central
              <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-full bg-blue-950/40 border border-blue-900/50 text-[#3B82F6]">
                {patients.length}
              </span>
            </button>
          </div>

          {/* Dynamic Sync state */}
          <div className="hidden md:flex items-center gap-2 text-[11px] font-mono font-medium text-emerald-400 bg-[#16191E] border border-[#262A31] px-3.5 py-2 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse inline-block shrink-0" />
            <span>OPERATING STATUS: PERSISTED OFFLINE</span>
          </div>
        </nav>

        {/* --- VIEW ROUTER TABS --- */}

        {/* 1. DISPATCHER MAP VIEW */}
        {activeTab === "map" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 auto-rows-max items-start">
            
            {/* Map Area */}
            <div className="lg:col-span-2 flex flex-col h-full min-h-[500px]">
              <MapContainer
                nurses={nurses}
                patients={patients}
                assignments={assignments}
                onUpdatePatientCoords={handleUpdatePatientCoords}
                selectedNurseId={selectedNurseId}
                onSelectNurse={setSelectedNurseId}
              />
            </div>

            {/* Smart Side Information Pane */}
            <div className="flex flex-col gap-6 h-full justify-between">
              
              {/* Gemini Smart AI Briefing Panel */}
              <div className="bg-gradient-to-b from-[#1E2530] to-[#12161E] text-[#E0E2E6] p-6 rounded-xl border border-[#262A31] shadow-xl relative overflow-hidden flex flex-col">
                <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                  <Sparkles className="w-32 h-32 text-blue-300" />
                </div>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#3B82F6] animate-pulse" />
                    <h3 className="font-bold text-sm tracking-tight text-[#E0E2E6]">GenAI Dispatcher Briefing</h3>
                  </div>
                  <button
                    onClick={() => triggerGeminiBriefing(nurses, patients, assignments)}
                    disabled={loadingBriefing}
                    className="p-1 rounded bg-white/5 hover:bg-white/15 text-[#E0E2E6] cursor-pointer transition-colors"
                    title="Force AI Refresh"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingBriefing ? "animate-spin" : ""}`} />
                  </button>
                </div>

                <div className="flex-1 text-xs leading-relaxed text-gray-300 font-sans mb-4 min-h-[160px] max-h-[220px] overflow-y-auto">
                  {loadingBriefing ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-2 text-blue-400">
                      <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
                      <span className="font-mono text-[10px] uppercase">Compiling Care Briefings...</span>
                    </div>
                  ) : (
                    <p className="whitespace-pre-line">{briefing || "No briefings generated."}</p>
                  )}
                </div>

                <div className="border-t border-[#262A31] pt-3.5 flex items-center justify-between text-[9px] font-mono tracking-wide text-gray-500">
                  <span className="uppercase tracking-wider">Node: {briefingSource || "Sync Initializing"}</span>
                  <span>SYSTEM ONLINE</span>
                </div>
              </div>

              {/* Real-World Command Center Console */}
              <div className="bg-[#16191E] p-5 rounded-xl border border-[#262A31] shadow-xl flex flex-col gap-4 relative overflow-hidden id-command-center">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4.5 h-4.5 text-[#3B82F6]" />
                    <h3 className="font-bold text-[#E0E2E6] text-sm tracking-tight">Command Center Console</h3>
                  </div>
                  <span className="text-[9px] font-mono bg-blue-950/40 border border-blue-900/50 text-[#3B82F6] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide">
                    RECALIBRATION ACTIVE
                  </span>
                </div>

                {/* Grid controls */}
                <div className="space-y-3">
                  {/* Traffic Selector */}
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                      Live Traffic & Weather Delay Conditions
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTrafficCondition("normal")}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold font-mono border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          trafficCondition === "normal"
                            ? "bg-emerald-950/35 border-emerald-500/50 text-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.1)]"
                            : "bg-[#1F242D] border-[#262A31] text-gray-400 hover:text-gray-200"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                        NORMAL (30 KM/H)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrafficCondition("heavy")}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold font-mono border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          trafficCondition === "heavy"
                            ? "bg-amber-950/35 border-amber-500/50 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.1)]"
                            : "bg-[#1F242D] border-[#262A31] text-gray-400 hover:text-gray-200"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" />
                        HEAVY (20 KM/H)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrafficCondition("rush_hour")}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold font-mono border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          trafficCondition === "rush_hour"
                            ? "bg-rose-950/35 border-rose-500/50 text-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.15)]"
                            : "bg-[#1F242D] border-[#262A31] text-gray-400 hover:text-gray-200"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block" />
                        RUSH HOUR (12 KM/H)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrafficCondition("stormy")}
                        className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold font-mono border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                          trafficCondition === "stormy"
                            ? "bg-indigo-950/35 border-indigo-500/50 text-indigo-300 shadow-[0_0_8px_rgba(99,102,241,0.1)]"
                            : "bg-[#1F242D] border-[#262A31] text-gray-400 hover:text-gray-200"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 inline-block" />
                        STORMY (16 KM/H)
                      </button>
                    </div>
                  </div>

                  {/* Simulator Player Controls */}
                  <div className="border-t border-[#262A31] pt-3 mt-1">
                    <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                      Live Route Playback Simulation
                    </label>
                    <div className="flex items-center gap-2">
                      {isSimulating ? (
                        <button
                          type="button"
                          onClick={handleStopSimulation}
                          className="flex-1 bg-amber-950/50 hover:bg-amber-900/50 text-amber-300 border border-amber-800/60 font-semibold py-2 px-3 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping inline-block" />
                          Pause Playback
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStartSimulation}
                          className="flex-1 bg-blue-950/50 hover:bg-blue-900/50 text-[#3B82F6] border border-blue-800/60 font-semibold py-2 px-3 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span className="w-2 h-2 rounded bg-blue-400 inline-block" />
                          Play Dispatch Run
                        </button>
                      )}
                      
                      <button
                        type="button"
                        onClick={triggerEmergencyAlarm}
                        className="bg-rose-950/50 hover:bg-rose-900/50 text-rose-400 border border-rose-900/50 font-semibold px-3 py-2 rounded-lg text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Simulate Critical Call"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
                        Crit Alarm
                      </button>
                    </div>

                    {/* Progress tracking details if active */}
                    {activeSimulationLog && (
                      <div className="mt-3 bg-[#111419] border border-blue-950/40 p-3 rounded-lg flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[8px] font-mono font-bold tracking-wider text-blue-400 uppercase">
                          <span>Real-time Telemetry feed</span>
                          <span className="animate-pulse">● PLAYING DISPATCH</span>
                        </div>
                        <p className="text-[10px] text-gray-300 leading-normal font-sans italic font-medium">
                          {activeSimulationLog}
                        </p>
                        
                        {/* Custom Progress bar */}
                        <div className="w-full bg-[#1A1E26] h-1.5 rounded-full overflow-hidden mt-1 border border-gray-800">
                          <div 
                            className="bg-blue-500 h-full transition-all duration-500"
                            style={{ 
                              width: `${assignments.length > 0 ? (completedVisitIds.length / assignments.length) * 100 : 0}%` 
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[8px] font-mono text-gray-500">
                          <span>Step: {simulationStep} / {assignments.length}</span>
                          <span>{Math.round(assignments.length > 0 ? (completedVisitIds.length / assignments.length) * 100 : 0)}% Complete</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Dynamic Queue OR Nurse Timeline Selection */}
              {selectedNurseId ? (
                (() => {
                  const nurse = nurses.find((n) => n.id === selectedNurseId);
                  const nurseRoute = assignments
                    .filter((a) => a.nurseId === selectedNurseId)
                    .sort((a, b) => a.sequence - b.sequence);
                  
                  return (
                    <div className="bg-[#16191E] p-6 rounded-xl border border-[#262A31] shadow-2xl flex-1 flex flex-col min-h-[260px] max-h-[350px]">
                      <div className="flex items-center justify-between mb-3 shrink-0">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div 
                            className="w-2.5 h-2.5 rounded-full shrink-0" 
                            style={{ backgroundColor: nurse?.color }} 
                          />
                          <h3 className="font-bold text-[#E0E2E6] text-sm tracking-tight truncate">
                            {nurse?.name}'s Timeline
                          </h3>
                        </div>
                        <button
                          onClick={() => setSelectedNurseId(null)}
                          className="text-[9px] uppercase font-mono bg-[#1F242D] hover:bg-[#252C37] text-gray-400 hover:text-white px-2 py-0.5 rounded border border-[#262A31] transition-colors cursor-pointer shrink-0"
                        >
                          Clear Selector
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto pr-1 relative pl-4 mt-2">
                        {/* Timeline vertical connector line */}
                        <div 
                          className="absolute left-1.5 top-2 bottom-5 w-0.5"
                          style={{ 
                            background: `linear-gradient(180deg, ${nurse?.color || "#3B82F6"} 0%, rgba(38,42,49,0.3) 100%)` 
                          }}
                        />

                        {/* Node 1: Start Base Clinic */}
                        <div className="relative mb-4 pl-4 text-xs">
                          {/* Anchor circle */}
                          <div 
                            className="absolute -left-[14.5px] top-1 w-2.5 h-2.5 rounded-full border bg-[#0F1115] z-10" 
                            style={{ borderColor: nurse?.color }}
                          />
                          <div>
                            <span className="text-[10px] font-mono text-[#3B82F6] font-bold uppercase tracking-wider block">
                              Depart Base • {nurse?.shiftStart}
                            </span>
                            <p className="font-semibold text-gray-300">Staff Origin Clinic</p>
                          </div>
                        </div>

                        {/* Patient stops */}
                        {nurseRoute.length === 0 ? (
                          <div className="text-gray-500 text-xs italic py-6 pl-4 font-mono">
                            No visits scheduled inside shift limits today.
                          </div>
                        ) : (
                          nurseRoute.map((asg) => {
                            const patient = patients.find((p) => p.id === asg.patientId);
                            if (!patient) return null;
                            const isCompleted = asg.status === "completed";

                            return (
                              <div key={asg.id} className="relative mb-5 pl-4 text-xs group">
                                {/* Stop Circle Anchor Checkbox */}
                                <button
                                  type="button"
                                  onClick={() => toggleVisitCompleted(asg.id)}
                                  className={`absolute -left-[18px] top-0.5 w-4 h-4 rounded-full border flex items-center justify-center bg-[#0F1115] hover:scale-110 active:scale-95 transition-all cursor-pointer z-10 ${
                                    isCompleted 
                                      ? "border-emerald-500 bg-emerald-500/20" 
                                      : "border-gray-600 hover:border-[#3B82F6]"
                                  }`}
                                  title={isCompleted ? "Restore Visit" : "Mark Visit Complete"}
                                >
                                  {isCompleted ? (
                                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                                  ) : (
                                    <div className="w-1.5 h-1.5 rounded-full bg-transparent group-hover:bg-[#3B82F6]" />
                                  )}
                                </button>

                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <p className={`font-bold transition-all truncate leading-tight ${
                                        isCompleted ? "text-gray-500 line-through" : "text-gray-200"
                                      }`}>
                                        {patient.isUrgent ? "🔴 " : ""}{patient.name}
                                      </p>
                                      <span className={`text-[8px] font-mono px-1 rounded uppercase font-extrabold ${
                                        patient.acuityLevel === "critical" 
                                          ? "bg-rose-950/40 text-rose-400 border border-rose-900/40" 
                                          : patient.acuityLevel === "high" 
                                            ? "bg-amber-950/40 text-amber-400 border border-amber-900/40"
                                            : "bg-blue-950/40 text-[#3B82F6] border border-blue-900/40"
                                      }`}>
                                        {patient.acuityLevel}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-gray-500 truncate mt-0.5">{patient.address}</p>
                                    
                                    {/* Task requirements */}
                                    {patient.requiredSkills.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {patient.requiredSkills.map(sk => (
                                          <span key={sk} className="bg-blue-950/20 text-[#3B82F6] border border-blue-900/20 text-[8px] font-semibold px-1 rounded">
                                            {sk}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="text-right shrink-0">
                                    <span className={`font-bold font-mono text-xs block ${isCompleted ? "text-emerald-500" : "text-[#3B82F6]"}`}>
                                      {asg.estimatedArrivalTime}
                                    </span>
                                    <span className="text-[9px] text-gray-500 block font-mono leading-none mt-0.5 font-bold">
                                      +{asg.estimatedTravelTime}m
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}

                        {/* Node Last: Shift End base return */}
                        <div className="relative pl-4 text-xs">
                          <div 
                            className="absolute -left-[14.5px] top-1 w-2.5 h-2.5 rounded-full border border-gray-700 bg-[#0F1115] z-10" 
                          />
                          <div>
                            <span className="text-[10px] font-mono text-gray-500 font-bold uppercase tracking-wider block">
                              End Shift • {nurse?.shiftEnd}
                            </span>
                            <p className="font-semibold text-gray-400">Return Origin Clinic</p>
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="bg-[#16191E] p-6 rounded-xl border border-[#262A31] shadow-2xl flex-1 flex flex-col min-h-[260px] max-h-[350px]">
                  <div className="flex items-center justify-between mb-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <FolderHeart className="w-4.5 h-4.5 text-[#3B82F6]" />
                      <h3 className="font-bold text-[#E0E2E6] text-sm tracking-tight">Active Assignment Queue</h3>
                    </div>
                    <span className="text-[10px] font-mono bg-[#1F242D] text-gray-400 px-2.5 py-0.5 rounded border border-[#262A31] font-bold">
                      {assignments.length} visits
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
                    {assignments.length === 0 ? (
                      <div className="text-center py-12 text-gray-500 font-mono text-xs">
                        No active nurse routes established. Expand personnel levels, or ensure nurses are marked Active.
                      </div>
                    ) : (
                      assignments
                        .sort((a, b) => {
                          if (a.nurseId !== b.nurseId) return a.nurseId.localeCompare(b.nurseId);
                          return a.sequence - b.sequence;
                        })
                        .map((asg) => {
                          const nurse = nurses.find((n) => n.id === asg.nurseId);
                          const patient = patients.find((p) => p.id === asg.patientId);
                          if (!nurse || !patient) return null;
                          const isCompleted = asg.status === "completed";

                          return (
                            <button 
                              key={asg.id}
                              type="button"
                              onClick={() => {
                                setSelectedNurseId(nurse.id);
                              }}
                              className={`p-3 rounded-lg border w-full flex items-center justify-between gap-3 text-xs text-left cursor-pointer ${
                                isCompleted
                                  ? "bg-emerald-950/10 border-emerald-900/30 opacity-70 text-gray-400"
                                  : patient.isUrgent 
                                    ? "bg-rose-950/30 border-rose-900/50 text-[#E0E2E6]" 
                                    : "bg-[#1A1E26] border-[#262A31] text-[#E0E2E6]"
                              } transition-transform hover:translate-x-0.5`}
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
                                {/* Nurse Assignment Visual Strip */}
                                <div 
                                  className="w-1.5 h-10 rounded-full shrink-0" 
                                  style={{ backgroundColor: nurse.color }}
                                />
                                <div className="min-w-0 flex-1">
                                  <p className={`font-bold leading-tight truncate ${isCompleted ? 'line-through text-gray-400' : 'text-gray-200'}`}>
                                    {patient.isUrgent ? "🔴 " : ""}{patient.name}
                                  </p>
                                  <p className="text-[10px] text-gray-400 font-mono mt-0.5 truncate">
                                    Assigned to: <span className="font-semibold text-gray-300">{nurse.name}</span>
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className={`font-bold font-mono block text-xs ${isCompleted ? 'text-emerald-500' : 'text-[#3B82F6]'}`}>
                                  {asg.estimatedArrivalTime}
                                </span>
                                <span className="text-[9px] text-gray-500 block font-mono">
                                  Step #{asg.sequence + 1} • {asg.estimatedTravelTime}m transit
                                </span>
                              </div>
                            </button>
                          );
                        })
                    )}
                  </div>
                </div>
              )}

            </div>

          </div>
        )}

        {/* 2. REAL-TIME ANALYTICS VIEW */}
        {activeTab === "analytics" && (
          <div className="flex flex-col gap-6">
            <RealTimeAnalytics
              nurses={nurses}
              patients={patients}
              assignments={assignments}
              summary={analyticsSummary}
              logs={logs}
            />
          </div>
        )}

        {/* 3. NURSE ROSTER VIEW */}
        {activeTab === "nurses" && (
          <div className="bg-[#16191E] rounded-xl border border-[#262A31] shadow-2xl overflow-hidden flex flex-col">
            
            {/* Header controls */}
            <div className="p-6 border-b border-[#262A31] bg-[#1C2026] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-[#E0E2E6] text-sm">Deployment Roster ({nurses.length} Total)</h3>
                <p className="text-xs text-gray-400 mt-1">Configure qualifications, shift parameters and dynamic field deployment.</p>
              </div>

              <button
                onClick={() => setShowAddNurse(!showAddNurse)}
                className="bg-[#3B82F6] hover:bg-blue-500 text-white text-xs font-semibold px-4.5 py-2.5 rounded-lg flex items-center gap-2 self-start transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Add New Care Worker
              </button>
            </div>

            {/* Search & Filter Row */}
            <div className="p-4 bg-[#111419] border-b border-[#262A31] flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between text-xs">
              <div className="flex-1 max-w-md">
                <input
                  type="text"
                  placeholder="Search care workers by name or ID..."
                  value={nurseSearch}
                  onChange={(e) => setNurseSearch(e.target.value)}
                  className="w-full bg-[#16191E] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-500"
                />
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-wider">Filter certifications:</span>
                <select
                  value={nurseSkillFilter}
                  onChange={(e) => setNurseSkillFilter(e.target.value)}
                  className="bg-[#16191E] border border-[#262A31] px-3 py-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none cursor-pointer"
                >
                  <option value="">All Certifications</option>
                  {ALL_SKILLS.map(skill => (
                    <option key={skill} value={skill}>{skill}</option>
                  ))}
                </select>
                <select
                  value={nurseStatusFilter}
                  onChange={(e) => setNurseStatusFilter(e.target.value)}
                  className="bg-[#16191E] border border-[#262A31] px-3 py-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="deployed">Deployed Only</option>
                  <option value="offduty">Off-Duty Only</option>
                </select>
                {(nurseSearch || nurseSkillFilter || nurseStatusFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setNurseSearch("");
                      setNurseSkillFilter("");
                      setNurseStatusFilter("all");
                    }}
                    className="text-[#3B82F6] hover:text-blue-400 font-mono text-[10px] uppercase font-bold cursor-pointer transition-colors"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            {/* Custom insert staff worker form */}
            {showAddNurse && (
              <form onSubmit={handleAddNurseSubmit} className="p-6 bg-[#1A1E26] border-b border-[#262A31] grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Staff Name</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. David Kim, RN"
                      value={newNurseName}
                      onChange={(e) => setNewNurseName(e.target.value)}
                      className="w-full bg-[#111419] border border-[#262A31] p-2.5 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Shift Starts</label>
                      <input 
                        type="time" 
                        value={newNurseShift.start}
                        onChange={(e) => setNewNurseShift({ ...newNurseShift, start: e.target.value })}
                        className="w-full bg-[#111419] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Shift Ends</label>
                      <input 
                        type="time" 
                        value={newNurseShift.end}
                        onChange={(e) => setNewNurseShift({ ...newNurseShift, end: e.target.value })}
                        className="w-full bg-[#111419] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Base Latitude</label>
                      <input 
                        type="number" 
                        step="0.0001"
                        required
                        value={newNurseBase.lat}
                        onChange={(e) => setNewNurseBase({ ...newNurseBase, lat: parseFloat(e.target.value) })}
                        className="w-full bg-[#111419] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Base Longitude</label>
                      <input 
                        type="number" 
                        step="0.0001"
                        required
                        value={newNurseBase.lon}
                        onChange={(e) => setNewNurseBase({ ...newNurseBase, lon: parseFloat(e.target.value) })}
                        className="w-full bg-[#111419] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Skills check cluster */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Clinical Certifications</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_SKILLS.map((skill) => {
                        const hasSkill = newNurseSkills.includes(skill);
                        return (
                          <label key={skill} className="flex items-center gap-2 text-xs text-gray-300 bg-[#111419] p-2 rounded border border-[#262A31] cursor-pointer select-none">
                            <input 
                              type="checkbox"
                              checked={hasSkill}
                              onChange={() => {
                                setNewNurseSkills(
                                  hasSkill 
                                    ? newNurseSkills.filter(s => s !== skill) 
                                    : [...newNurseSkills, skill]
                                );
                              }}
                              className="accent-blue-500"
                            />
                            <span>{skill}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Gear checkboxes */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Equipment Carried</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_EQUIPMENT.map((gear) => {
                        const hasGear = newNurseEquipment.includes(gear);
                        return (
                          <label key={gear} className="flex items-center gap-2 text-xs text-gray-300 bg-[#111419] p-2 rounded border border-[#262A31] cursor-pointer select-none">
                            <input 
                              type="checkbox"
                              checked={hasGear}
                              onChange={() => {
                                setNewNurseEquipment(
                                  hasGear 
                                    ? newNurseEquipment.filter(g => g !== gear) 
                                    : [...newNurseEquipment, gear]
                                );
                              }}
                              className="accent-blue-500"
                            />
                            <span>{gear}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-4">
                    <button 
                      type="button" 
                      onClick={() => setShowAddNurse(false)}
                      className="text-xs font-semibold px-4 py-2 rounded text-gray-400 bg-[#1F242D] hover:bg-[#252C37] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="text-xs font-semibold px-5 py-2 rounded text-white bg-[#3B82F6] hover:bg-blue-500 cursor-pointer"
                    >
                      Save Nurse
                    </button>
                  </div>
                </div>
              </form>
            )}

             {/* Nurses Data Grid Content */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-400 border-collapse">
                <thead className="bg-[#1C2026] text-gray-300 font-bold border-b border-[#262A31] text-[10px] tracking-wider uppercase">
                  <tr>
                    <th scope="col" className="px-6 py-4">Nurse Core</th>
                    <th scope="col" className="px-6 py-4">Clinical Certifications</th>
                    <th scope="col" className="px-6 py-4">Equipment Cargo</th>
                    <th scope="col" className="px-6 py-4">Shift Span</th>
                    <th scope="col" className="px-6 py-4">Base Clinic</th>
                    <th scope="col" className="px-6 py-4 text-center">Operational Route</th>
                    <th scope="col" className="px-6 py-4 text-center">Active Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262A31]">
                  {nurses
                    .filter((nurse) => {
                      const matchesSearch = 
                        nurse.name.toLowerCase().includes(nurseSearch.toLowerCase()) || 
                        nurse.id.toLowerCase().includes(nurseSearch.toLowerCase());
                      const matchesSkill = 
                        nurseSkillFilter === "" || 
                        nurse.skills.includes(nurseSkillFilter);
                      const matchesStatus = 
                        nurseStatusFilter === "all" || 
                        (nurseStatusFilter === "deployed" && nurse.active) || 
                        (nurseStatusFilter === "offduty" && !nurse.active);
                      return matchesSearch && matchesSkill && matchesStatus;
                    })
                    .map((nurse) => (
                      <tr key={nurse.id} className="hover:bg-[#1A1E26]/40 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-3.5 h-3.5 rounded-full" 
                            style={{ backgroundColor: nurse.color }}
                          />
                          <div>
                            <p className="font-bold text-[#E0E2E6] text-sm leading-tight">{nurse.name}</p>
                            <span className="font-mono text-[9px] text-gray-500 tracking-wider">REF ID: {nurse.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {nurse.skills.map((skill) => (
                            <span key={skill} className="bg-blue-950/40 border border-blue-900/50 text-[#3B82F6] text-[9px] font-semibold px-2 py-0.5 rounded-full">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-gray-300">
                        {nurse.equipment.join(", ") || "-"}
                      </td>
                      <td className="px-6 py-4 font-mono font-medium text-gray-300">
                        {nurse.shiftStart} - {nurse.shiftEnd}
                      </td>
                      <td className="px-6 py-4 font-mono text-gray-500">
                        {nurse.baseLatitude.toFixed(4)}, {nurse.baseLongitude.toFixed(4)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {nurse.active ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedNurseId(nurse.id);
                              setActiveTab("map");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold font-mono text-[#3B82F6] bg-[#1F242D] hover:bg-[#252C37] border border-[#262A31] transition-all cursor-pointer"
                          >
                            <MapIcon className="w-3.5 h-3.5" />
                            Inspect Route
                          </button>
                        ) : (
                          <span className="text-[10px] font-mono text-gray-600 uppercase font-semibold">Route Offline</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => toggleNurseActive(nurse.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold font-mono tracking-wider ${
                            nurse.active 
                              ? "bg-emerald-950/50 border border-emerald-900/50 text-emerald-400" 
                              : "bg-[#1F242D] border border-[#262A31] text-gray-400"
                          } transition-all cursor-pointer`}
                        >
                          <Power className="w-3 h-3" />
                          {nurse.active ? "DEPLOYED" : "OFF-DUTY"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. CLINICAL CENSUS / PATIENTS VIEW */}
        {activeTab === "patients" && (
          <div className="bg-[#16191E] rounded-xl border border-[#262A31] shadow-2xl overflow-hidden flex flex-col">
            
            {/* Header controls */}
            <div className="p-6 border-b border-[#262A31] bg-[#1C2026] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-[#E0E2E6] text-sm">Active Roster Outpatients ({patients.length} Total)</h3>
                <p className="text-xs text-gray-400 mt-1">Manage triage status, address indexing, clinical guidelines and care metrics.</p>
              </div>

              <button
                onClick={() => setShowAddPatient(!showAddPatient)}
                className="bg-[#3B82F6] hover:bg-blue-500 text-white text-xs font-semibold px-4.5 py-2.5 rounded-lg flex items-center gap-2 self-start transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Admit New Client
              </button>
            </div>

            {/* Search & Filter Row */}
            <div className="p-4 bg-[#111419] border-b border-[#262A31] flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between text-xs">
              <div className="flex-1 max-w-md">
                <input
                  type="text"
                  placeholder="Search outpatients by name, ID, address..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  className="w-full bg-[#16191E] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none placeholder-gray-500"
                />
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-wider">Acuity:</span>
                <select
                  value={patientAcuityFilter}
                  onChange={(e) => setPatientAcuityFilter(e.target.value)}
                  className="bg-[#16191E] border border-[#262A31] px-3 py-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none cursor-pointer"
                >
                  <option value="all">All Acuities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High Acuity</option>
                  <option value="medium">Medium Acuity</option>
                  <option value="low">Low Acuity</option>
                </select>

                <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-wider ml-1">Urgency:</span>
                <select
                  value={patientUrgentFilter}
                  onChange={(e) => setPatientUrgentFilter(e.target.value)}
                  className="bg-[#16191E] border border-[#262A31] px-3 py-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none cursor-pointer"
                >
                  <option value="all">All Cases</option>
                  <option value="urgent">🔴 Urgent Only</option>
                  <option value="normal">Standard Only</option>
                </select>

                {(patientSearch || patientAcuityFilter !== "all" || patientUrgentFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setPatientSearch("");
                      setPatientAcuityFilter("all");
                      setPatientUrgentFilter("all");
                    }}
                    className="text-[#3B82F6] hover:text-blue-400 font-mono text-[10px] uppercase font-bold cursor-pointer transition-colors"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            {/* Custom insert outpatient form */}
            {showAddPatient && (
              <form onSubmit={handleAddPatientSubmit} className="p-6 bg-[#1A1E26] border-b border-[#262A31] grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Client Full Name</label>
                      <input 
                        type="text"
                        required
                        placeholder="e.g. Abigail Diaz"
                        value={newPatName}
                        onChange={(e) => setNewPatName(e.target.value)}
                        className="w-full bg-[#111419] border border-[#262A31] p-2.5 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Triage Acuity</label>
                      <select
                        value={newPatAcuity}
                        onChange={(e) => setNewPatAcuity(e.target.value as AcuityLevel)}
                        className="w-full bg-[#111419] border border-[#262A31] p-2.5 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      >
                        <option value="low">Low Acuity</option>
                        <option value="medium">Medium Acuity</option>
                        <option value="high">High Acuity</option>
                        <option value="critical">Critical</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Home Map Address</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. 540 Riverside Dr, Morningside"
                      value={newPatAddress}
                      onChange={(e) => setNewPatAddress(e.target.value)}
                      className="w-full bg-[#111419] border border-[#262A31] p-2.5 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Latitude</label>
                      <input 
                        type="number" 
                        step="0.0001"
                        required
                        value={newPatBase.lat}
                        onChange={(e) => setNewPatBase({ ...newPatBase, lat: parseFloat(e.target.value) })}
                        className="w-full bg-[#111419] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Longitude</label>
                      <input 
                        type="number" 
                        step="0.0001"
                        required
                        value={newPatBase.lon}
                        onChange={(e) => setNewPatBase({ ...newPatBase, lon: parseFloat(e.target.value) })}
                        className="w-full bg-[#111419] border border-[#262A31] p-2 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Clinical Guidelines / Care Instructions</label>
                    <textarea 
                      rows={3}
                      placeholder="Enter details on patient treatment needs, background, etc."
                      value={newPatNotes}
                      onChange={(e) => setNewPatNotes(e.target.value)}
                      className="w-full bg-[#111419] border border-[#262A31] p-2.5 text-xs text-white rounded-lg focus:ring-1 focus:ring-[#3B82F6] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Skills check cluster */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Required Clinical Certification</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_SKILLS.map((skill) => {
                        const hasSkill = newPatSkills.includes(skill);
                        return (
                          <label key={skill} className="flex items-center gap-2 text-xs text-gray-300 bg-[#111419] p-2 rounded border border-[#262A31] cursor-pointer select-none">
                            <input 
                              type="checkbox"
                              checked={hasSkill}
                              onChange={() => {
                                setNewPatSkills(
                                  hasSkill 
                                    ? newPatSkills.filter(s => s !== skill) 
                                    : [...newPatSkills, skill]
                                );
                              }}
                              className="accent-blue-500"
                            />
                            <span>{skill}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Gear checkboxes */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 tracking-wider uppercase mb-1.5">Required Equipments Cargo</label>
                    <div className="grid grid-cols-2 gap-2">
                      {ALL_EQUIPMENT.map((gear) => {
                        const hasGear = newPatEquipment.includes(gear);
                        return (
                          <label key={gear} className="flex items-center gap-2 text-xs text-gray-300 bg-[#111419] p-2 rounded border border-[#262A31] cursor-pointer select-none">
                            <input 
                              type="checkbox"
                              checked={hasGear}
                              onChange={() => {
                                setNewPatEquipment(
                                  hasGear 
                                    ? newPatEquipment.filter(g => g !== gear) 
                                    : [...newPatEquipment, gear]
                                );
                              }}
                              className="accent-blue-500"
                            />
                            <span>{gear}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-4">
                    <button 
                      type="button" 
                      onClick={() => setShowAddPatient(false)}
                      className="text-xs font-semibold px-4 py-2 rounded text-gray-400 bg-[#1F242D] hover:bg-[#252C37]"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="text-xs font-semibold px-5 py-2 rounded text-white bg-[#3B82F6] hover:bg-blue-500"
                    >
                      Process Admittance
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Patients Data Grid Content */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-gray-400 border-collapse">
                <thead className="bg-[#1C2026] text-gray-300 font-bold border-b border-[#262A31] text-[10px] tracking-wider uppercase">
                  <tr>
                    <th scope="col" className="px-6 py-4">Client Core</th>
                    <th scope="col" className="px-6 py-4">Triage Status</th>
                    <th scope="col" className="px-6 py-4">Address Coordinates</th>
                    <th scope="col" className="px-6 py-4">Required Certifications</th>
                    <th scope="col" className="px-6 py-4">Clinical Guidance notes</th>
                    <th scope="col" className="px-6 py-4 text-center">Discharge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262A31]">
                  {patients
                    .filter((pat) => {
                      const matchesSearch = 
                        pat.name.toLowerCase().includes(patientSearch.toLowerCase()) || 
                        pat.id.toLowerCase().includes(patientSearch.toLowerCase()) ||
                        pat.address.toLowerCase().includes(patientSearch.toLowerCase());
                      const matchesAcuity = 
                        patientAcuityFilter === "all" || 
                        pat.acuityLevel === patientAcuityFilter;
                      const matchesUrgent = 
                        patientUrgentFilter === "all" || 
                        (patientUrgentFilter === "urgent" && pat.isUrgent) || 
                        (patientUrgentFilter === "normal" && !pat.isUrgent);
                      return matchesSearch && matchesAcuity && matchesUrgent;
                    })
                    .map((pat) => {
                      const isCritical = pat.acuityLevel === "critical";
                    const isHigh = pat.acuityLevel === "high";

                    let acuityBadge = "bg-emerald-950/40 text-emerald-400 border border-emerald-900/50";
                    if (isCritical) {
                      acuityBadge = "bg-rose-950/40 text-rose-400 border border-rose-900/50 font-extrabold animate-pulse";
                    } else if (isHigh) {
                      acuityBadge = "bg-amber-950/40 text-amber-400 border border-amber-900/50 font-semibold";
                    } else if (pat.acuityLevel === "medium") {
                      acuityBadge = "bg-blue-950/40 text-blue-400 border border-blue-900/50";
                    }

                    return (
                      <tr key={pat.id} className="hover:bg-[#1A1E26]/40 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-bold text-[#E0E2E6] text-sm leading-none flex items-center gap-1.5">
                              {pat.isUrgent && <span className="text-xs animate-bounce">🔴</span>}
                              {pat.name}
                            </p>
                            <span className="text-[10px] text-gray-500 font-mono tracking-wide mt-1.5 block">
                              REF ID: {pat.id}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[9px] font-bold font-mono tracking-wider uppercase ${acuityBadge}`}>
                            {pat.acuityLevel}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-[#E0E2E6] font-medium leading-tight">{pat.address}</p>
                          <span className="text-[10px] text-gray-500 font-mono mt-0.5">
                            [{pat.latitude.toFixed(4)}, {pat.longitude.toFixed(4)}]
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {pat.requiredSkills.map((skill) => (
                              <span key={skill} className="bg-blue-950/40 border border-blue-900/50 text-[#3B82F6] text-[9px] font-semibold px-2 py-0.5 rounded-full">
                                {skill}
                              </span>
                            ))}
                            {pat.requiredEquipment.map((gear) => (
                              <span key={gear} className="bg-[#1F242D] border border-[#262A31] text-gray-300 text-[9px] font-mono px-2 py-0.5 rounded">
                                {gear}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 max-w-xs text-xs text-gray-300 line-clamp-2 mt-4 inline-block">
                          {pat.notes}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => handleDeletePatient(pat.id, pat.name)}
                            className="bg-[#1F242D] border border-[#262A31] p-2 text-gray-400 hover:text-rose-400 rounded-lg hover:bg-rose-950/30 cursor-pointer transition-colors"
                            title="Discharge Patient"
                          >
                            <Trash2 className="w-4.5 h-4.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
              </>
            )
          )
        }

      </main>

      {/* Modern Compact Page Footer */}
      <footer className="bg-[#111419] border-t border-[#262A31] py-6 mt-auto shrink-0 select-none">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500 font-mono">
          <p>© {new Date().getFullYear()} CareRoute AI. Developed according to clinical field dispatch guidelines.</p>
          <div className="flex gap-4">
            <span className="hover:text-gray-300 cursor-pointer">Offline Triage Compliant</span>
            <span>•</span>
            <span className="hover:text-gray-300 cursor-pointer">Encryption Synced</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
