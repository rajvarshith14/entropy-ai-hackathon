import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Share2, Plus, CheckCircle2 } from "lucide-react";
import { HackathonData, Task, TaskStatus, DashboardStats } from "../types";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import AnalyticsGrid from "./AnalyticsGrid";
import Roadmap from "./Roadmap";
import RiskMonitor from "./RiskMonitor";
import Settings from "./Settings";
import KanbanBoard from "./KanbanBoard";
import TaskModal from "./TaskModal";
import TaskFormModal from "./TaskFormModal";
import AISensei from "./AISensei";
import TeamOverview from "./TeamOverview";
import { calculateEntropy, calculateFeasibility } from "../utils/helpers";
import {
  generatePersonalRoadmaps,
  subscribeToRoadmapProgress,
  updateBurnoutFromRoadmapProgress,
} from "../utils/roadmap";
import { differenceInSeconds } from "date-fns";
import { supabase } from "../lib/supabase";

interface DashboardProps {
  data: HackathonData;
  onUpdateData: (data: HackathonData) => void;
  teamId: string | null;
}

export default function Dashboard({
  data,
  onUpdateData,
  teamId,
}: DashboardProps) {

  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>("");
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [members, setMembers] = useState<any[]>([]);
  const [roadmaps, setRoadmaps] = useState<Record<string, import("../types").TeammateRoadmap>>({});
  const [sidebarSettings, setSidebarSettings] = useState({
    showRoadmap: !!data.featureDescription,
    showRisk: true,
  });

  /* =========================================
     LOAD & REALTIME SYNC TEAM MEMBERS
  ========================================== */

  useEffect(() => {
    if (!teamId) return;

    const fetchMembers = async () => {
      const { data, error } = await supabase
        .from("team_members")
        .select("*")
        .eq("team_id", teamId);

      if (!error && data) {
        setMembers(data);
      }
    };

    fetchMembers();

    const channel = supabase
      .channel(`team-members-${teamId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "team_members",
          filter: `team_id=eq.${teamId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setMembers((prev) => [...prev, payload.new]);
            alert(`${payload.new.user_id} joined the team 🎉`);
          }

          if (payload.eventType === "DELETE") {
            setMembers((prev) =>
              prev.filter((m) => m.id !== payload.old.id)
            );
          }

          if (payload.eventType === "UPDATE") {
            setMembers((prev) =>
              prev.map((m) =>
                m.id === payload.new.id ? payload.new : m
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [teamId]);

  /* =========================================
     ROADMAP GENERATION
  ========================================= */

  // whenever a valid problem statement exists or members change, regen roadmaps
  useEffect(() => {
    if (data.featureDescription && members.length) {
      const generated = generatePersonalRoadmaps(data.featureDescription, members);
      setRoadmaps(generated);
    }
  }, [data.featureDescription, members]);

  const fetchAiAnalysis = async () => {
    if (!data.featureDescription) return;
    setAiLoading(true);
    try {
      const prompt = `You are an expert project manager and technical writer. Given the problem statement below, produce a clear project analysis and documentation including: summary, objectives, suggested tech stack, high-level architecture, milestones with estimated time, task breakdown, risks, testing strategy, and success criteria.\n\nProblem statement:\n${data.featureDescription}\n\nProvide structured sections and bullet lists.`;

      const res = await fetch('/api/ai-sensei', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: prompt }),
      });

      const json = await res.json();
      setAiAnalysis(json.reply || 'No analysis returned.');
    } catch (err) {
      console.error('AI analysis error', err);
      setAiAnalysis('AI generation failed. Try again.');
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (!data.featureDescription) {
      setAiAnalysis(null);
      return;
    }
    fetchAiAnalysis();
    // regenerate when problem statement changes
  }, [data.featureDescription]);

  // hook for realtime progress updates (placeholder)
  useEffect(() => {
    if (!teamId) return;
    const unsubscribe = subscribeToRoadmapProgress(teamId, (newRoadmaps) => {
      setRoadmaps(newRoadmaps);
    });
    return () => unsubscribe?.();
  }, [teamId]);

  /* =========================================
     DASHBOARD STATS
  ========================================== */

  const stats = useMemo((): DashboardStats => {

    const now = new Date();
    const start = new Date(data.startTime);
    const end = new Date(
      start.getTime() + data.durationHours * 3600 * 1000
    );

    const timeRemaining = Math.max(
      0,
      differenceInSeconds(end, now)
    );

    const remainingHours = timeRemaining / 3600;

    const workloadDistribution = members.map((m) => ({
      name: m.user_id,
      hours: 0,
      limit: 12,
    }));

    return {
      entropyScore: calculateEntropy(data.tasks, members),
      feasibilityScore: calculateFeasibility(data.tasks, remainingHours),
      workloadDistribution,
      timeRemaining,
    };

  }, [data, members]);

  /* =========================================
     TASK ACTIONS
  ========================================== */

  const handleTaskMove = (taskId: string, newStatus: TaskStatus) => {
    const updatedTasks = data.tasks.map((t) =>
      t.id === taskId ? { ...t, status: newStatus } : t
    );

    onUpdateData({ ...data, tasks: updatedTasks });
  };

  const handleAddTask = (newTask: Task) => {
    onUpdateData({
      ...data,
      tasks: [...data.tasks, newTask],
    });
  };

  const handleShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setToastMessage('Team link copied!');
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleCopyInviteCode = () => {
    const code = data.inviteCode || teamId || '';
    if (!code) return;
    navigator.clipboard.writeText(code);
    setToastMessage('Invite code copied!');
    setTimeout(() => setToastMessage(''), 3000);
  };

  /* =========================================
     UI
  ========================================== */

  return (
    <div className="flex min-h-screen bg-[#0A0A0B] text-white">

      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        showRoadmap={sidebarSettings.showRoadmap}
        showRisk={sidebarSettings.showRisk}
      />

      <div className="flex-1 flex flex-col">

        <TopBar
          startTime={data.startTime}
          durationHours={data.durationHours}
          entropyScore={stats.entropyScore}
          feasibilityScore={stats.feasibilityScore}
        />

        <main className="flex-1 p-8 overflow-y-auto">

          {activeTab === "dashboard" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">

              <div className="flex justify-between">
                <div>
                  <h1 className="text-3xl font-bold">{data.hackathonName}</h1>
                  <p className="text-zinc-500">
                    Coordination analytics for {data.teamName}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={handleShareLink}
                    className="px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl"
                  >
                    <Share2 size={16}/> Share Team Link
                  </button>

                  <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2">
                    <div className="text-xs text-zinc-400 mr-3">Invite:</div>
                    <div className="font-mono text-sm text-zinc-200 mr-3">{data.inviteCode || teamId || '—'}</div>
                    <button onClick={handleCopyInviteCode} className="px-3 py-1 bg-indigo-600 rounded-md text-white mr-3">Copy</button>
                  </div>

                  <button
                    onClick={() => setIsAddTaskOpen(true)}
                    className="px-4 py-2 bg-indigo-600 rounded-xl"
                  >
                    <Plus size={16}/> Add Task
                  </button>
                </div>
              </div>

              {data.featureDescription && (
                <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Current Problem Statement</h3>
                      <p className="text-zinc-300 mt-2 whitespace-pre-wrap">{data.featureDescription}</p>
                    </div>
                    <div className="flex-shrink-0 ml-6">
                      <button
                        onClick={() => fetchAiAnalysis()}
                        disabled={aiLoading}
                        className="px-3 py-2 bg-indigo-600 rounded-md"
                      >
                        {aiLoading ? 'Regenerating…' : 'Regenerate Analysis'}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 text-sm text-zinc-300 whitespace-pre-wrap">
                    {aiLoading && !aiAnalysis ? (
                      <div>Generating AI analysis…</div>
                    ) : (
                      <div>{aiAnalysis || 'AI analysis will appear here.'}</div>
                    )}
                  </div>
                </section>
              )}

              <AnalyticsGrid stats={stats} />
            </motion.div>
          )}

          {/* dedicated kanban tab so the board shows when the sidebar item is clicked */}
          {activeTab === "kanban" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="flex justify-between">
                <h2 className="text-2xl font-bold">Kanban Board</h2>
                <button
                  onClick={() => setIsAddTaskOpen(true)}
                  className="px-4 py-2 bg-indigo-600 rounded-xl"
                >
                  <Plus size={16}/> Add Task
                </button>
              </div>

              <KanbanBoard
                tasks={data.tasks}
                members={members}
                onTaskMove={handleTaskMove}
                onTaskClick={setSelectedTask}
              />
            </motion.div>
          )}

          {activeTab === "roadmap" && (
            <Roadmap
              members={members as import("../types").TeamMember[]}
              roadmaps={roadmaps}
              teamId={teamId}
              onUpdateStep={(memberId, stepId, status) => {
                // update local roadmap state when a step status changes
                setRoadmaps((prev) => {
                  const copy = { ...prev };
                  const rm = copy[memberId];
                  if (!rm) return prev;
                  rm.steps = rm.steps.map((s) =>
                    s.id === stepId ? { ...s, status } : s
                  );
                  // recalc current highlight
                  const nextCurrent = rm.steps.find((s) => s.status !== 'completed');
                  rm.steps = rm.steps.map((s) => ({ ...s, isCurrent: s === nextCurrent }));
                  copy[memberId] = rm;
                  return copy;
                });
                // propagation hooks
                updateBurnoutFromRoadmapProgress(memberId, stepId, status);
                // TODO: record to activity log
              }}
            />
          )}

          {activeTab === "ai-sensei" && (
            <AISensei teamId={teamId} />
          )}

          {activeTab === "team" && (
            <TeamOverview
              data={data}
              members={members}
              teamId={teamId}
              onUpdateData={onUpdateData}
            />
          )}

          {activeTab === 'risk' && (
            <RiskMonitor members={members as any} tasks={data.tasks} />
          )}

          {activeTab === 'settings' && (
            <Settings
              showRoadmap={sidebarSettings.showRoadmap}
              showRisk={sidebarSettings.showRisk}
              onChange={(opts) => setSidebarSettings(opts)}
            />
          )}

        </main>
      </div>

      <TaskModal
        task={selectedTask}
        members={members}
        onClose={() => setSelectedTask(null)}
      />

      <TaskFormModal
        isOpen={isAddTaskOpen}
        onClose={() => setIsAddTaskOpen(false)}
        onAdd={handleAddTask}
        members={members}
      />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 bg-emerald-600 px-6 py-3 rounded-2xl flex gap-3"
          >
            <CheckCircle2 size={20}/>
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}