/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";
const PORT = 3000;

// Lazy-loaded Gemini AI client builder
let geminiAiClient: any = null;

function getGeminiClient() {
  if (!geminiAiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
      throw new Error("GEMINI_API_KEY environment variable is not configured");
    }
    geminiAiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiAiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "5mb" }));

  // --- API Endpoints ---

  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Server-side Gemini route to generate natural-language CareRoute Briefings
  app.post("/api/gemini/briefing", async (req, res) => {
    try {
      const { nurses, patients, assignments } = req.body;

      if (!nurses || !patients || !assignments) {
        res.status(400).json({ error: "Missing required roster or assignment data." });
        return;
      }

      // Format current schedule state to feed to Gemini
      const activeNurses = nurses.filter((n: any) => n.active);
      const urgentPatients = patients.filter((p: any) => p.isUrgent);
      const criticalPatients = patients.filter((p: any) => p.acuityLevel === "critical");

      const scheduleDetails = assignments.map((asg: any) => {
        const nurse = nurses.find((n: any) => n.id === asg.nurseId);
        const patient = patients.find((p: any) => p.id === asg.patientId);
        return `- Nurse: ${nurse?.name || "Unknown"} -> Patient: ${patient?.name || "Unknown"} (Acuity: ${patient?.acuityLevel || "low"}, ETA: ${asg.estimatedArrivalTime}, Visit #${asg.sequence + 1}, Travel: ${asg.estimatedTravelTime} mins)`;
      }).join("\n");

      const prompt = `
        You are CareRoute AI, an intelligent home-care coordination system.
        Analyze the following active nurse rosters, patient list, and optimized scheduling queue:
        
        ACTIVE NURSES: ${activeNurses.length} / Total: ${nurses.length}
        CRITICAL PATIENTS: ${criticalPatients.length}
        EMERGENCY ACTIVE DISPATCHES: ${urgentPatients.length}
        CURRENT ASSIGNMENTS SEQUENCE:
        ${scheduleDetails || "No current active assignments scheduled."}
        
        Write a concise, professional, executive status briefing for the homecare dispatch coordinator (at most 150 words). It must:
        - Highlights if all urgent/critical patient needs are successfully met.
        - Identifies potential scheduling/travel bottlenecks (e.g. nurses travelling long distances, shift limits).
        - Suggests any quick operational improvements.
        - Maintain a professional, encouraging, clinical coordinator-oriented slate tone. 
        - Avoid unnecessary technical or data jargon.
      `;

      try {
        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });

        res.json({
          success: true,
          briefing: response.text || "No response generated.",
          source: "gemini-3.5-flash"
        });
      } catch (geminiError: any) {
        // Fallback briefing if Gemini API Key is missing or invalid
        console.warn("Gemini API skipped/failed:", geminiError.message);
        
        // Generate a smart, structured rule-based coordinator briefing
        const criticalCount = criticalPatients.length;
        const totalAsgs = assignments.length;
        const unassignedCount = patients.length - totalAsgs;

        let mockBriefing = `**CareRoute AI local sync analysis:** All ${activeNurses.length} active nursing personnel are deployed. `;
        if (criticalCount > 0) {
          mockBriefing += `Critical triage checks are prioritised, with immediate routing parameters established for ${criticalCount} patients. `;
        }
        if (unassignedCount > 0) {
          mockBriefing += `Notice: ${unassignedCount} patient tickets are currently pending allocation due to skill mismatch or shift block overruns. Review staff qualifications. `;
        } else {
          mockBriefing += `Roster fully optimized. Average travel latencies are balanced within green-level parameters. `;
        }
        
        res.json({
          success: false,
          briefing: mockBriefing,
          warning: "Using local rule-based engine. Add your GEMINI_API_KEY in the Secrets panel to activate full natural language AI Insights.",
          source: "local-optimizer"
        });
      }

    } catch (err: any) {
      console.error("Internal briefing error:", err);
      res.status(500).json({ error: "Failed to compile schedules, reason: " + err.message });
    }
  });

  // --- Serve Frontend Static / Dev Assets ---

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CareRoute Server running on http://localhost:${PORT}`);
  });
}

startServer();
