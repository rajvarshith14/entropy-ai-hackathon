// src/components/TeamOverview.tsx
import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Users, CheckCircle2, Flame, TrendingUp, Zap, X } from "lucide-react";
import { HackathonData, TeamMember, Task } from "../types";
import { cn } from "../utils/helpers";
import { supabase } from "../lib/supabase";

/**
 * TeamOverview
 * - Fetches team members from Supabase for the active team
 * - Subscribes to realtime INSERT / UPDATE / DELETE events for team_members
 * - Shows lightweight toast when new member joins
 * - Allows role assignment (updates DB and local state)
 *
 * Replace your current TeamOverview.tsx file with this file.
 */

interface TeamOverviewProps {
  data: HackathonData;
  teamId: string | null;
  members?: MemberRow[];
  onUpdateData: (data: HackathonData) => void;
}

type MemberRow = {
  id: string;
  team_id: string;
  user_id: string;
  role: string;
  joined_at?: string;
  // optional additional fields that your DB may have
  name?: string;
};

export default function TeamOverview({ data, onUpdateData, teamId, members: externalMembers }: TeamOverviewProps) {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MemberRow | null>(null);
  const [toasts, setToasts] = useState<{ id: string; text: string }[]>([]);


  // helper: show transient toast
  const showToast = (text: string) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  };

  // fetch members once teamId is available

  useEffect(() => {
    if (!teamId) {
      setMembers([]);
      return;
    }

    let mounted = true;
    setLoading(true);

    // accept externally-provided members (from parent) as a fast path
    if (externalMembers && externalMembers.length) {
      setMembers(externalMembers);
      setLoading(false);
      return () => { mounted = false; };
    }

    const fetchMembers = async () => {
      const { data: rows, error } = await supabase
        .from("team_members")
        .select("*")
        .eq("team_id", teamId);

      if (error) {
        console.error("Failed to load team members:", error);
      } else if (mounted) {
        setMembers(rows || []);
      }
      setLoading(false);
    };

    fetchMembers();

    // realtime subscription for inserts/updates/deletes in team_members for this team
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
        (payload: any) => {
          const ev = payload.eventType || payload.type || null;
          const newRow = payload.new;
          const oldRow = payload.old;

          // INSERT
          if (payload.eventType === "INSERT" || ev === "INSERT") {
            // push toast
            const who = newRow?.user_id ?? newRow?.name ?? "New member";
            showToast(`${who} joined the team 🎉`);
            // refresh or optimistically add
            setMembers((m) => {
              // avoid duplicate
              if (m.find((x) => x.id === newRow.id)) return m;
              return [...m, newRow];
            });
            return;
          }

          // UPDATE
          if (payload.eventType === "UPDATE" || ev === "UPDATE") {
            setMembers((m) => m.map((row) => (row.id === newRow.id ? newRow : row)));
            return;
          }

          // DELETE
          if (payload.eventType === "DELETE" || ev === "DELETE") {
            setMembers((m) => m.filter((row) => row.id !== oldRow.id));
            return;
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [teamId]);

  // quick stats
  const stats = useMemo(() => {
    const total = members.length;
    const unassigned = members.filter((m) => !m.role || m.role === "Unassigned").length;
    return { total, unassigned };
  }, [members]);

  // assign role handler
  const assignRole = async (memberId: string, role: string) => {
    // optimistic UI update
    setMembers((m) => m.map((row) => (row.id === memberId ? { ...row, role } : row)));

    const { error } = await supabase
      .from("team_members")
      .update({ role })
      .eq("id", memberId);

    if (error) {
      console.error("Failed to update role:", error);
      showToast("Failed to update role — try again.");
      // rollback: refetch entry
      const { data: refreshed } = await supabase
        .from("team_members")
        .select("*")
        .eq("id", memberId)
        .single();
      if (refreshed) setMembers((m) => m.map((r) => (r.id === memberId ? refreshed : r)));
    } else {
      // optional: let owner know
      showToast("Role updated");
    }
  };

  // render fallback when no teamId
  if (!teamId) {
    return (
      <div className="p-8">
        <h2 className="text-xl font-bold text-white">Team Overview</h2>
        <p className="text-zinc-500 mt-2">No team selected. Create or join a team first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Team Overview</h1>
          <p className="text-zinc-500">Members who joined with invite code are shown here.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-zinc-400">Team ID</div>
          <div className="font-mono text-xs text-zinc-300 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded">{teamId}</div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SummaryCard label="Total Members" value={stats.total} icon={<Users size={16} />} color="text-indigo-400" />
        <SummaryCard label="Unassigned Roles" value={stats.unassigned} icon={<CheckCircle2 size={16} />} color="text-amber-400" />
        <SummaryCard label="Realtime" value={loading ? "Loading..." : "Active"} icon={<Zap size={16} />} color="text-emerald-400" />
      </div>

      {/* Member grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {members.length === 0 && (
          <div className="col-span-full p-6 bg-zinc-900/40 border border-zinc-800 rounded-lg text-zinc-500">
            No team members yet. When teammates join using the invite code they will appear here.
          </div>
        )}

        {members.map((m) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-zinc-400">Member</div>
                <div className="font-bold text-white">{m.user_id || m.name || "Unnamed"}</div>
                <div className="text-xs text-zinc-500 mt-1">Joined {m.joined_at ? new Date(m.joined_at).toLocaleString() : "—"}</div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <select
                  value={m.role || "Unassigned"}
                  onChange={(e) => assignRole(m.id, e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 px-3 py-1 rounded text-xs"
                >
                  <option value="Unassigned">Unassigned</option>
                  <option value="Frontend">Frontend</option>
                  <option value="Backend">Backend</option>
                  <option value="AI">AI</option>
                  <option value="Design">Design</option>
                  <option value="Presentation">Presentation</option>
                </select>
                <button
                  className="text-xs text-zinc-400 hover:text-white"
                  onClick={() => setSelectedMember(m)}
                >
                  View
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Member detail modal */}
      <AnimatePresence>
        {selectedMember && (
          <MemberDetailModal member={selectedMember} onClose={() => setSelectedMember(null)} />
        )}
      </AnimatePresence>

      {/* Toasts */}
      <div className="fixed right-6 top-6 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="bg-zinc-900 border border-zinc-800 px-4 py-2 rounded shadow"
          >
            <div className="text-sm text-zinc-200">{t.text}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------
   Small helper components
   ------------------------- */

function SummaryCard({ label, value, icon, color }: { label: string; value: string | number; icon: React.ReactNode; color?: string }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
      <div className="flex items-center gap-2 text-zinc-500 mb-1">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <div className={cn("text-xl font-bold", color || "text-white")}>{value}</div>
    </div>
  );
}

function MemberDetailModal({ member, onClose }: { member: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/60" />
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="relative max-w-2xl w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-bold text-lg text-white">{member.user_id || member.name}</div>
            <div className="text-xs text-zinc-400">Role: {member.role || "Unassigned"}</div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-400 hover:text-white"><X size={18} /></button>
        </div>

        <div className="space-y-4 text-sm text-zinc-300">
          <div>Joined: {member.joined_at ? new Date(member.joined_at).toLocaleString() : "—"}</div>
          <div>Member ID: <span className="font-mono text-xs text-zinc-400">{member.id}</span></div>
          <div className="pt-4 text-zinc-400 italic">Activity, tasks, and deeper telemetry will appear here.</div>
        </div>

      </motion.div>
    </div>
  );
}