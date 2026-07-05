/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Nurse, Patient, Assignment, AnalyticsSummary } from "../types";
import { 
  TrendingUp, 
  Activity, 
  ShieldAlert, 
  Clock, 
  Navigation, 
  Sparkles, 
  Wifi, 
  Cpu 
} from "lucide-react";

interface RealTimeAnalyticsProps {
  nurses: Nurse[];
  patients: Patient[];
  assignments: Assignment[];
  summary: AnalyticsSummary;
  logs: any[];
}

export default function RealTimeAnalytics({
  nurses,
  patients,
  assignments,
  summary,
  logs
}: RealTimeAnalyticsProps) {
  const [liveMetrics, setLiveMetrics] = useState({
    activeTransits: 0,
    averageSpeedKmh: 30,
    utilizationIndex: 78,
    responseTimeAvg: 24,
    signalsReceived: 452
  });

  // Simulated live-ticker telemetry ticks
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveMetrics((prev) => {
        const deltaSpeed = (Math.random() - 0.5) * 2;
        const deltaUtil = (Math.random() - 0.5) * 1.5;
        const addedSignals = Math.floor(Math.random() * 3);
        
        return {
          activeTransits: assignments.filter(a => a.status === "ongoing").length,
          averageSpeedKmh: Math.max(18, Math.min(45, parseFloat((prev.averageSpeedKmh + deltaSpeed).toFixed(1)))),
          utilizationIndex: Math.max(50, Math.min(98, Math.round(prev.utilizationIndex + deltaUtil))),
          responseTimeAvg: Math.max(12, Math.min(40, prev.responseTimeAvg + (Math.random() > 0.6 ? 1 : -1))),
          signalsReceived: prev.signalsReceived + addedSignals
        };
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [assignments]);

  // Max utilization value for charting bounds
  const activeNursesList = nurses.filter(n => n.active);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 id-analytics-hub">
      {/* Metric Cards Top Row */}
      <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Core summary panel saved */}
        <div className="bg-[#16191E] p-5 rounded-xl border border-[#262A31] shadow-sm flex items-center gap-4 hover:border-[#3B82F6] transition-colors">
          <div className="w-12 h-12 bg-[#1F242D] text-[#3B82F6] rounded-lg flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <p className="text-xs font-mono tracking-wider text-gray-400 uppercase font-semibold">Triage Optimization</p>
            <h4 className="text-2xl font-bold font-sans text-[#E0E2E6] tracking-tight mt-0.5">
              {summary.hoursSaved} hrs
            </h4>
            <p className="text-[10px] text-[#3B82F6] font-medium mt-0.5">Travel overhead saved today</p>
          </div>
        </div>

        {/* Live response time */}
        <div className="bg-[#16191E] p-5 rounded-xl border border-[#262A31] shadow-sm flex items-center gap-4 hover:border-rose-900 transition-colors">
          <div className="w-12 h-12 bg-[#1F242D] text-rose-400 rounded-lg flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-mono tracking-wider text-gray-400 uppercase font-semibold">Avg Critical Response</p>
            <h4 className="text-2xl font-bold font-sans text-[#E0E2E6] tracking-tight mt-0.5">
              {summary.avgAcuityResponseTime.critical || 18} mins
            </h4>
            <p className="text-[10px] text-rose-400 font-medium mt-0.5">Time to terminal target site</p>
          </div>
        </div>

        {/* Fleet Travel Latency */}
        <div className="bg-[#16191E] p-5 rounded-xl border border-[#262A31] shadow-sm flex items-center gap-4 hover:border-emerald-900 transition-colors">
          <div className="w-12 h-12 bg-[#1F242D] text-emerald-400 rounded-lg flex items-center justify-center shrink-0">
            <Navigation className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-mono tracking-wider text-gray-400 uppercase font-semibold">Total Fleet Transit</p>
            <h4 className="text-2xl font-bold font-sans text-[#E0E2E6] tracking-tight mt-0.5">
              {summary.totalTravelMinutes} mins
            </h4>
            <p className="text-[10px] text-emerald-400 font-medium mt-0.5">Aggregated distance latency</p>
          </div>
        </div>

        {/* Live Telemetry Signals */}
        <div className="bg-[#16191E] p-5 rounded-xl border border-[#262A31] shadow-sm flex items-center gap-4 hover:border-blue-950 transition-colors">
          <div className="w-12 h-12 bg-[#1F242D] text-blue-400 rounded-lg flex items-center justify-center shrink-0">
            <Wifi className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <p className="text-xs font-mono tracking-wider text-gray-400 uppercase font-semibold">Triage Signals IoT</p>
            <h4 className="text-2xl font-bold font-sans text-[#E0E2E6] tracking-tight mt-0.5">
              {liveMetrics.signalsReceived}
            </h4>
            <p className="text-[10px] text-blue-400 font-medium mt-0.5">Live offline health packets</p>
          </div>
        </div>
      </div>

      {/* SVG Custom Render Graphs: Nurse Utilization */}
      <div className="bg-[#16191E] p-6 rounded-xl border border-[#262A31] shadow-2xl flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4.5 h-4.5 text-[#3B82F6]" />
            <h4 className="font-semibold text-[#E0E2E6] text-sm tracking-tight">Staff Utilization Index</h4>
          </div>
          <span className="text-[10px] font-mono bg-[#1F242D] text-[#3B82F6] px-2 py-0.5 border border-[#262A31] rounded-full font-bold">
            SHIFT COMPLIANCE
          </span>
        </div>

        <p className="text-xs text-gray-400 mb-6 leading-relaxed">
          Aggregated assessment of nursing shiftsspent actively traveling and treating patients versus idle periods.
        </p>

        {/* SVG Custom Bar Chart */}
        <div className="flex-1 flex flex-col justify-center space-y-4">
          {activeNursesList.length === 0 ? (
            <div className="text-center py-10 text-gray-400 font-mono text-xs">No active staff roster loaded</div>
          ) : (
            activeNursesList.map((nurse) => {
              const utilValue = summary.nurseUtilization[nurse.id] || 0;
              let barColor = "bg-indigo-600";
              let textColor = "text-indigo-600";
              if (utilValue > 85) {
                barColor = "bg-rose-500";
                textColor = "text-rose-600";
              } else if (utilValue < 40) {
                barColor = "bg-amber-500";
                textColor = "text-amber-600";
              } else {
                barColor = "bg-emerald-500";
                textColor = "text-emerald-600";
              }

              return (
                <div key={`chart-util-${nurse.id}`} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-gray-300">{nurse.name}</span>
                    <span className={`font-mono font-bold ${textColor}`}>{utilValue}%</span>
                  </div>
                  <div className="h-2.5 bg-[#1F242D] rounded-full w-full overflow-hidden border border-[#262A31]">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
                      style={{ width: `${utilValue}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SVG Custom Render Graphs: Response Times by Acuity */}
      <div className="bg-[#16191E] p-6 rounded-xl border border-[#262A31] shadow-2xl flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4.5 h-4.5 text-rose-400" />
            <h4 className="font-semibold text-[#E0E2E6] text-sm tracking-tight">Triage Timings by Acuity</h4>
          </div>
          <span className="text-[10px] font-mono bg-[#1F242D] border border-[#262A31] text-rose-400 px-2 py-0.5 rounded-full font-bold">
            LATENCY CHECK
          </span>
        </div>

        <p className="text-xs text-gray-400 mb-6 leading-relaxed">
          Response delays in minutes compared across patient classification tiers, prioritizing urgent levels.
        </p>

        {/* Custom Grid Layout Visualization */}
        <div className="flex-1 flex flex-col justify-center space-y-4">
          {(["critical", "high", "medium", "low"] as const).map((level) => {
            const timeVal = summary.avgAcuityResponseTime[level] || 0;
            const maxRefVal = 100; // max minutes scale caps
            const percentageWidth = Math.min(100, Math.max(12, (timeVal / maxRefVal) * 100));

            let barBg = "bg-rose-500";
            let labelText = "text-rose-400";
            let badgeBg = "bg-rose-950/40 border border-rose-900/50";
            if (level === "low") {
              barBg = "bg-emerald-500";
              labelText = "text-emerald-400";
              badgeBg = "bg-emerald-950/40 border border-emerald-900/50";
            } else if (level === "medium") {
              barBg = "bg-blue-500";
              labelText = "text-blue-400";
              badgeBg = "bg-blue-950/40 border border-blue-900/50";
            } else if (level === "high") {
              barBg = "bg-amber-500";
              labelText = "text-amber-400";
              badgeBg = "bg-amber-950/40 border border-amber-900/50";
            }

            return (
              <div key={`acuity-chart-${level}`} className="flex items-center gap-3">
                <span className={`w-14 shrink-0 text-[10px] font-bold font-mono tracking-wider uppercase px-1.5 py-0.5 rounded ${badgeBg} ${labelText} text-center`}>
                  {level}
                </span>
                <div className="flex-1 h-7 bg-[#0F1115] border border-[#262A31] rounded flex items-center relative overflow-hidden">
                  <div 
                    className={`h-full opacity-80 rounded-r transition-all duration-700 ${barBg}`}
                    style={{ width: `${percentageWidth}%` }}
                  />
                  <span className="absolute right-2 text-[10px] font-bold font-mono text-gray-300 z-10">
                    {timeVal} mins
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-time Ticker Logs System */}
      <div className="bg-[#16191E] p-6 rounded-xl border border-[#262A31] shadow-2xl flex flex-col h-full lg:col-span-1">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Wifi className="w-4.5 h-4.5 text-[#3B82F6]" />
            <h4 className="font-semibold text-[#E0E2E6] text-sm tracking-tight">Real-Time Operational Ticker</h4>
          </div>
          <span className="flex items-center gap-1 text-[9px] font-bold font-mono text-[#3B82F6]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> LIVE PACKETS
          </span>
        </div>

        <p className="text-xs text-gray-400 mb-4 leading-relaxed">
          Triage audit events logged via decentralized local storage nodes to verify network and offline compliance.
        </p>

        {/* Scrollable logs layout */}
        <div className="flex-1 bg-gray-950 font-mono text-[10px] text-emerald-400/90 leading-normal p-4 rounded-lg overflow-y-auto max-h-[190px] border border-gray-800 shadow-inner">
          {logs.length === 0 ? (
            <div className="text-gray-600 text-center py-10 italic">Initializing local audit stream...</div>
          ) : (
            [...logs].reverse().map((log) => {
              const timeFormatted = new Date(log.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
              });

              let label = "INFO";
              let labelCol = "text-sky-400";
              if (log.type === "emergency") {
                label = "ALARM";
                labelCol = "text-rose-500 font-bold";
              } else if (log.type === "optimization") {
                label = "AUTO";
                labelCol = "text-indigo-400";
              } else if (log.type === "status_change") {
                label = "TICK";
                labelCol = "text-emerald-400";
              }

              return (
                <div key={`log-${log.id}`} className="mb-2 border-b border-gray-900 pb-1 hover:bg-white/5 p-0.5 rounded transition-colors">
                  <span className="text-gray-500 mr-1.5">[{timeFormatted}]</span>
                  <span className={`mr-1.5 opacity-90 ${labelCol}`}>[{label}]</span>
                  <p className="mt-0.5 inline text-gray-300">{log.message}</p>
                  {log.details && (
                    <span className="text-gray-500 block text-[9px] mt-0.5">
                      &gt; {log.details}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
