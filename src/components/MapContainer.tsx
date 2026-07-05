/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from "react";
import { Nurse, Patient, Assignment } from "../types";
import { MapPin, Users, HeartPulse, ShieldAlert, Crosshair } from "lucide-react";

interface MapContainerProps {
  nurses: Nurse[];
  patients: Patient[];
  assignments: Assignment[];
  onUpdatePatientCoords: (patientId: string, lat: number, lon: number) => void;
  selectedNurseId: string | null;
  onSelectNurse: (nurseId: string | null) => void;
}

// Coordinate bounding box for mapping latitudes and longitudes to full visual grid percentages (0% - 100%)
const LAT_MIN = 40.7000;
const LAT_MAX = 40.8200;
const LON_MIN = -74.0500;
const LON_MAX = -73.9400;

export default function MapContainer({
  nurses,
  patients,
  assignments,
  onUpdatePatientCoords,
  selectedNurseId,
  onSelectNurse
}: MapContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingPatientId, setDraggingPatientId] = useState<string | null>(null);

  // Helper converter: GPS coordinates to SVG percentages
  const getXY = (lat: number, lon: number) => {
    // Latitude decreases as we go downwards on screen
    const yPct = 100 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100;
    const xPct = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 100;
    return {
      x: Math.max(2, Math.min(98, xPct)),
      y: Math.max(2, Math.min(98, yPct))
    };
  };

  // Helper converter: SVG percentages back to GPS coordinates
  const getLatLon = (xPct: number, yPct: number) => {
    const lat = LAT_MIN + ((100 - yPct) / 100) * (LAT_MAX - LAT_MIN);
    const lon = LON_MIN + (xPct / 100) * (LON_MAX - LON_MIN);
    return { lat: parseFloat(lat.toFixed(6)), lon: parseFloat(lon.toFixed(6)) };
  };

  // Handle Dragging patient node around the city grid
  const handleMouseDown = (e: React.MouseEvent, patientId: string) => {
    e.preventDefault();
    setDraggingPatientId(patientId);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingPatientId || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const xRaw = e.clientX - rect.left;
    const yRaw = e.clientY - rect.top;

    const xPct = (xRaw / rect.width) * 100;
    const yPct = (yRaw / rect.height) * 100;

    const boundsValX = Math.max(2, Math.min(98, xPct));
    const boundsValY = Math.max(2, Math.min(98, yPct));

    const { lat, lon } = getLatLon(boundsValX, boundsValY);
    onUpdatePatientCoords(draggingPatientId, lat, lon);
  };

  const handleMouseUpOrLeave = () => {
    setDraggingPatientId(null);
  };

  useEffect(() => {
    if (draggingPatientId) {
      const handleGlobalMouseUp = () => setDraggingPatientId(null);
      window.addEventListener("mouseup", handleGlobalMouseUp);
      return () => window.removeEventListener("mouseup", handleGlobalMouseUp);
    }
  }, [draggingPatientId]);

  // Group assignments by nurse
  const nursePaths = nurses.reduce((acc, nurse) => {
    const nurseAsgs = assignments
      .filter((a) => a.nurseId === nurse.id)
      .sort((a, b) => a.sequence - b.sequence);
    acc[nurse.id] = nurseAsgs;
    return acc;
  }, {} as { [key: string]: Assignment[] });

  return (
    <div className="flex flex-col h-full bg-[#16191E] rounded-xl border border-[#262A31] shadow-2xl overflow-hidden id-map-panel">
      {/* City Map Header Controls */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#262A31] bg-[#111419]">
        <div className="flex items-center gap-2">
          <Crosshair className="w-5 h-5 text-[#3B82F6] animate-pulse" />
          <h3 className="font-semibold text-[#E0E2E6] text-sm tracking-tight">Interactive Dispatch Grid</h3>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-gray-400 font-medium">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] inline-block"></span> Care Base
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span> Critical Client
          </span>
          <span className="flex items-center gap-1 font-mono bg-[#1F242D] border border-[#262A31] px-1.5 py-0.5 rounded text-gray-300">
            DRAG NODES TO REROUTE
          </span>
        </div>
      </div>

      {/* Map visual canvas area */}
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        className="relative flex-1 bg-[#0F1115] min-h-[440px] select-none overflow-hidden"
        style={{
          backgroundImage: `
            radial-gradient(rgba(59, 130, 246, 0.15) 1.5px, transparent 1.5px),
            linear-gradient(to right, rgba(38, 42, 49, 0.3) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(38, 42, 49, 0.3) 1px, transparent 1px)
          `,
          backgroundSize: "24px 24px, 48px 48px, 48px 48px",
          backgroundPosition: "center"
        }}
      >
        {/* Simplified city neighborhood grid tags */}
        <div className="absolute top-8 left-12 text-[10px] font-mono tracking-widest text-gray-600 pointer-events-none select-none">
          NORTH HILLS DISTRICT
        </div>
        <div className="absolute bottom-8 right-12 text-[10px] font-mono tracking-widest text-gray-600 pointer-events-none select-none">
          EAST-SIDE HARBOR
        </div>
        <div className="absolute top-1/2 left-1/3 text-[10px] font-mono tracking-widest text-gray-600 pointer-events-none select-none -translate-y-1/2">
          MIDTOWN COMMERCIAL
        </div>
        <div className="absolute bottom-1/4 left-10 text-[10px] font-mono tracking-widest text-gray-600 pointer-events-none select-none">
          WEST RIVER ESTUARIES
        </div>

        {/* SVG overlay containing routes and lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          <defs>
            {nurses.map((nurse) => (
              <marker
                key={`arrow-${nurse.id}`}
                id={`arrow-${nurse.id}`}
                viewBox="0 0 10 10"
                refX="18"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={nurse.color} />
              </marker>
            ))}
          </defs>

          {/* Draw active routing lines for each nurse */}
          {nurses.map((nurse) => {
            if (!nurse.active) return null;
            const route = nursePaths[nurse.id] || [];
            if (route.length === 0) return null;

            // Highlight path if is selected nurse, or fade out if another is selected
            const isHighlighted = selectedNurseId === null || selectedNurseId === nurse.id;
            const strokeOpacity = isHighlighted ? 0.8 : 0.15;
            const strokeWidth = isHighlighted ? 3 : 1.5;

            // Start coordinates from nurse base clinic
            const startXY = getXY(nurse.baseLatitude, nurse.baseLongitude);
            let pathString = `M ${startXY.x}% ${startXY.y}%`;

            route.forEach((asg) => {
              const pat = patients.find((p) => p.id === asg.patientId);
              if (pat) {
                const patXY = getXY(pat.latitude, pat.longitude);
                pathString += ` L ${patXY.x}% ${patXY.y}%`;
              }
            });

            return (
              <g key={`path-group-${nurse.id}`} className="transition-opacity duration-300">
                {/* SVG Path visual line */}
                <path
                  d={pathString}
                  fill="none"
                  stroke={nurse.color}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  markerEnd={`url(#arrow-${nurse.id})`}
                  strokeDasharray={isHighlighted ? "6, 4" : "none"}
                >
                  {isHighlighted && (
                    <animate
                      attributeName="stroke-dashoffset"
                      values="100;0"
                      dur="25s"
                      repeatCount="indefinite"
                    />
                  )}
                </path>

                {/* Animated dash flow pulses */}
                {isHighlighted && (
                  <path
                    d={pathString}
                    fill="none"
                    stroke={nurse.color}
                    strokeWidth={strokeWidth * 1.8}
                    strokeOpacity={0.4}
                    strokeDasharray="15, 120"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      values="300;0"
                      dur="8s"
                      repeatCount="indefinite"
                    />
                  </path>
                )}
              </g>
            );
          })}
        </svg>

        {/* Base Stations (Nurses Base Stations) */}
        {nurses.map((nurse) => {
          if (!nurse.active) return null;
          const xy = getXY(nurse.baseLatitude, nurse.baseLongitude);
          const isSelected = selectedNurseId === nurse.id;

          return (
            <div
              key={`base-${nurse.id}`}
              onClick={() => onSelectNurse(isSelected ? null : nurse.id)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer transition-all duration-300 p-1 rounded-lg ${
                isSelected ? "scale-125 ring-2 ring-offset-2" : "hover:scale-110"
              }`}
              style={{
                left: `${xy.x}%`,
                top: `${xy.y}%`,
                backgroundColor: nurse.color,
                boxShadow: isSelected ? `0 0 16px ${nurse.color}` : "none",
                transform: "translate(-50%, -50%)"
              }}
              title={`Base Clinic: ${nurse.name}`}
            >
              <Users className="w-4 h-4 text-white" />
              {/* Tooltip detail tag */}
              <span className="absolute left-full ml-1.5 px-2 py-0.5 rounded text-[9px] bg-gray-900/90 text-white font-mono whitespace-nowrap opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
                Base ({nurse.id})
              </span>
            </div>
          );
        })}

        {/* Patient Location pins */}
        {patients.map((pat) => {
          const xy = getXY(pat.latitude, pat.longitude);
          const isDragging = draggingPatientId === pat.id;
          
          // Find assignment to check order index and who visits
          const asg = assignments.find((a) => a.patientId === pat.id);
          const nurse = asg ? nurses.find((n) => n.id === asg.nurseId) : null;

          const isCritical = pat.acuityLevel === "critical";
          const isHigh = pat.acuityLevel === "high";

          // Dynamic colors according to acuity
          let badgeColor = "bg-emerald-950/90 border-emerald-800/80 text-emerald-300";
          let dotColor = "bg-emerald-400";
          if (isCritical) {
            badgeColor = "bg-rose-950/95 border-rose-800/80 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.15)]";
            dotColor = "bg-rose-500";
          } else if (isHigh) {
            badgeColor = "bg-amber-950/90 border-amber-800/80 text-amber-300";
            dotColor = "bg-amber-400";
          } else if (pat.acuityLevel === "medium") {
            badgeColor = "bg-blue-950/90 border-blue-800/80 text-blue-300";
            dotColor = "bg-blue-400";
          }

          // Urgent emergency alarm state
          const pulseRingClass = pat.isUrgent
            ? "animate-ping border-red-500 opacity-75"
            : isCritical
            ? "animate-pulse border-rose-400 opacity-60"
            : "";

          return (
            <div
              key={`pin-${pat.id}`}
              onMouseDown={(e) => handleMouseDown(e, pat.id)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 cursor-grab group transition-transform ${
                isDragging ? "cursor-grabbing scale-125 z-40" : "hover:scale-105"
              }`}
              style={{
                left: `${xy.x}%`,
                top: `${xy.y}%`,
                transform: "translate(-50%, -50%)"
              }}
            >
              {/* Glow pulses for urgent or critical cases */}
              {(isCritical || pat.isUrgent) && (
                <div className={`absolute -inset-2.5 rounded-full border-2 ${pulseRingClass} pointer-events-none`} />
              )}

              {/* Pin design element */}
              <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border shadow-sm ${badgeColor} transition-all`}>
                {pat.isUrgent ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600 animate-bounce" />
                ) : isCritical ? (
                  <HeartPulse className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                ) : (
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                )}
                
                <div className="flex flex-col select-none">
                  <span className="text-[10px] font-bold tracking-tight whitespace-nowrap leading-none">
                    {pat.name}
                  </span>
                  {nurse && (
                    <span 
                      className="text-[8px] font-mono font-semibold mt-0.5 whitespace-nowrap leading-none transition-colors"
                      style={{ color: nurse.color }}
                    >
                      {nurse.id} (ETA {asg.estimatedArrivalTime})
                    </span>
                  )}
                  {!nurse && (
                    <span className="text-[8px] font-mono text-gray-400 mt-0.5 whitespace-nowrap leading-none uppercase">
                      UNASSIGNED
                    </span>
                  )}
                </div>

                {/* Patient order sequence numbers */}
                {nurse && (
                  <span 
                    className="flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold text-white leading-none shrink-0"
                    style={{ backgroundColor: nurse.color }}
                  >
                    {asg.sequence + 1}
                  </span>
                )}
              </div>

              {/* Hover node utility detail tooltip */}
              <div className="absolute top-full left-1/2 mt-1 -translate-x-1/2 hidden group-hover:block bg-gray-900 border border-gray-800 text-[10px] text-gray-200 p-2 rounded shadow-xl z-50 pointer-events-none w-48">
                <p className="font-bold text-white text-[11px] mb-0.5">{pat.name}</p>
                <p className="text-gray-400 font-mono mb-1">{pat.address}</p>
                <p className="mb-0.5">
                  <span className="text-gray-400">Acuity:</span>{" "}
                  <span className="font-semibold uppercase tracking-wider text-[9px] text-amber-400">
                    {pat.acuityLevel}
                  </span>
                </p>
                {pat.requiredSkills.length > 0 && (
                  <p className="mb-0.5">
                    <span className="text-gray-400">Skills:</span> {pat.requiredSkills.join(", ")}
                  </p>
                )}
                <p className="text-[9px] text-gray-500 font-mono mt-1 border-t border-gray-800 pt-1 italic">
                  Drag pin to live-recalculate routes
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
