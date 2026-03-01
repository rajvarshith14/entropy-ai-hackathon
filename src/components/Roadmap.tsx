import React, { useState } from "react";
import { motion } from "motion/react";
import { TeamMember, TeammateRoadmap, RoadmapStep } from "../types";
import { cn } from "../utils/helpers";

interface RoadmapProps {
  members: TeamMember[];
  roadmaps: Record<string, TeammateRoadmap>;
  teamId: string | null;
  onUpdateStep: (memberId: string, stepId: string, status: RoadmapStep['status']) => void;
}

// maximum visible columns before overflow invite slot appears
const MAX_MEMBERS = 6;

export default function Roadmap({ members, roadmaps, teamId, onUpdateStep }: RoadmapProps) {
  const [expanded, setExpanded] = useState<{ [memberId: string]: string | null }>({});

  const toggleExpand = (memberId: string, stepId: string) => {
    setExpanded((prev) => ({
      ...prev,
      [memberId]: prev[memberId] === stepId ? null : stepId,
    }));
  };

  const handleStatusChange = (
    memberId: string,
    step: RoadmapStep,
    newStatus: RoadmapStep['status']
  ) => {
    onUpdateStep(memberId, step.id, newStatus);
  };

  if (!teamId) {
    return (
      <div className="p-8 text-zinc-500">
        Select or join a team to view the roadmap.
      </div>
    );
  }

  if (!Object.keys(roadmaps).length) {
    return (
      <div className="p-8 text-zinc-500">
        Roadmap will appear here after a problem statement is saved.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto py-8 px-4">
      <div className="flex gap-8 items-start">
        {members.map((m) => {
          const rm = roadmaps[m.id];
          if (!rm) return null; // skip members without roadmap
          return (
            <div key={m.id} className="min-w-[280px] flex-shrink-0">
              <div className="flex flex-col items-center mb-4">
                {m.avatar ? (
                  <img
                    src={m.avatar}
                    alt={m.name}
                    className="w-12 h-12 rounded-full border border-zinc-700"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700">
                    <span className="text-zinc-500 text-xs">{m.name?.[0] || '?'}</span>
                  </div>
                )}
                <div className="mt-2 text-sm font-semibold text-white text-center">
                  {m.name || (m as any).user_id || m.id}
                </div>
                <div className="text-[10px] text-zinc-400 mt-1">{m.role || (m as any).role || 'Unassigned'}</div>
              </div>

              <div className="bg-zinc-800 text-zinc-300 text-xs p-3 rounded-md mb-4 text-center">
                {rm.summary || 'Role & Tasks'}
              </div>

              <div className="relative flex flex-col items-center">
                {rm.steps.map((step, idx) => {
                  const isCurrent = step.isCurrent;
                  return (
                    <div key={step.id} className="flex flex-col items-center">
                      {/* vertical connector line except first */}
                      {idx > 0 && (
                        <div className="w-px h-8 bg-zinc-700" />
                      )}

                      <button
                        onClick={() => toggleExpand(m.id, step.id)}
                        className={cn(
                          "relative w-8 h-8 bg-zinc-900 transform rotate-45",
                          isCurrent &&
                            "border-2 border-blue-500 animate-pulse"
                        )}
                      />

                      {expanded[m.id] === step.id && (
                        <div className="mt-2 p-3 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 w-72">
                          <div className="font-bold mb-1">{step.title}</div>
                          <div className="mb-2 text-zinc-400">{step.description}</div>
                          <div className="flex gap-2">
                            {(['not-started','started','in-progress','completed'] as RoadmapStep['status'][]).map((status) => (
                              <button
                                key={status}
                                onClick={() => handleStatusChange(m.id, step, status)}
                                className={cn(
                                  "px-2 py-0.5 text-[10px] rounded",
                                  status === step.status
                                    ? "bg-indigo-600 text-white"
                                    : "bg-zinc-800 text-zinc-400"
                                )}
                              >
                                {status.replace('-', ' ')}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* invite slot if team not full */}
        {members.length < MAX_MEMBERS && (
          <div className="min-w-[220px] flex-shrink-0 flex flex-col items-center justify-center border-2 border-dashed border-zinc-600 rounded-2xl p-4">
            <div className="text-zinc-400 text-sm">+ Invite Teammate</div>
          </div>
        )}
      </div>
    </div>
  );
}
