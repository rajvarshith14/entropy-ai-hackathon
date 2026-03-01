import React, { useMemo } from 'react';
import { TeamMember, Task } from '../types';
import { cn } from '../utils/helpers';
import { Clock, Activity } from 'lucide-react';

interface RiskMonitorProps {
  members: TeamMember[];
  tasks: Task[];
}

// map skillLevel to a numeric proefficiency multiplier
function proefficiencyScore(level?: string) {
  if (!level) return 1.0;
  switch (level) {
    case 'Beginner': return 0.85;
    case 'Intermediate': return 1.0;
    case 'Advanced': return 1.15;
    default: return 1.0;
  }
}

function daysUntil(dateIso?: string) {
  if (!dateIso) return Infinity;
  const d = new Date(dateIso);
  const now = new Date();
  return Math.max(0, (d.getTime() - now.getTime()) / (1000 * 3600 * 24));
}

export default function RiskMonitor({ members, tasks }: RiskMonitorProps) {
  const capacity = Math.max(1, members.length);

  const perMember = useMemo(() => {
    return members.map((m) => {
      const assigned = tasks.filter((t) => t.assigneeId === m.id);
      const weight = assigned.reduce((a, t) => a + (t.estimatedHours || 0), 0);

      // urgency heuristic: earlier deadlines increase urgency multiplier
      let urgency = 1.0;
      if (assigned.length) {
        const soonestDays = Math.min(...assigned.map((t) => daysUntil(t.deadline)));
        if (soonestDays <= 1) urgency = 1.5;
        else if (soonestDays <= 3) urgency = 1.25;
        else urgency = 1.0;
      }

      const pro = proefficiencyScore((m as any).skillLevel || (m as any).skill_level);

      const loadFactor = ((weight * urgency) / capacity) * pro;

      return {
        member: m,
        weight,
        urgency,
        proefficiency: pro,
        loadFactor,
        assignedCount: assigned.length,
      };
    });
  }, [members, tasks, capacity]);

  // Inline gauge component (semicircular speedometer)
  function Gauge({ value, max }: { value: number; max: number }) {
    const v = Math.max(0, Math.min(1, value / max));
    const size = 88;
    const stroke = 8;
    const r = (size - stroke) / 2;
    const cx = size / 2;
    const cy = size / 2;

    // start at 180deg (left) to 0deg (right) — semicircle
    const startAngle = Math.PI; // 180deg
    const endAngle = Math.PI * (1 - v); // 180 -> 0 as v 0->1

    const startX = cx + r * Math.cos(startAngle);
    const startY = cy + r * Math.sin(startAngle);
    const endX = cx + r * Math.cos(endAngle);
    const endY = cy + r * Math.sin(endAngle);

    const largeArc = v > 0.5 ? 1 : 0;

    const pathD = `M ${startX} ${startY} A ${r} ${r} 0 ${largeArc} 0 ${endX} ${endY}`;

    const color = value > max * 0.66 ? '#fb7185' : value > max * 0.33 ? '#f59e0b' : '#34d399';

    return (
      <div className="flex items-center gap-3">
        <svg width={size} height={size / 2} viewBox={`0 0 ${size} ${size / 2}`} className="block">
          <defs>
            <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#000" floodOpacity="0.4" />
            </filter>
          </defs>
          <g transform={`translate(0,0)`}>
            <path d={`M ${startX} ${startY} A ${r} ${r} 0 1 0 ${cx + r} ${cy}`} stroke="#262626" strokeWidth={stroke} fill="none" strokeLinecap="round" />
            <path d={pathD} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" filter="url(#soft)" />
          </g>
        </svg>
        <div className="text-right">
          <div className="text-sm font-semibold">{value.toFixed(1)}</div>
          <div className="text-xs text-zinc-400">of {max}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Risk Monitor</h1>
          <p className="text-zinc-400 mt-1">Team workload and urgency overview.</p>
        </div>
        <div className="text-sm text-zinc-400 flex items-center gap-2">
          <Clock size={16} /> Updated live
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
          <div className="text-xs text-zinc-400 uppercase tracking-widest">Team Capacity</div>
          <div className="text-lg font-bold mt-1">{capacity} members</div>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
          <div className="text-xs text-zinc-400 uppercase tracking-widest">Active Tasks</div>
          <div className="text-lg font-bold mt-1">{tasks.filter(t => t.status !== 'Completed').length}</div>
        </div>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
          <div className="text-xs text-zinc-400 uppercase tracking-widest">Average Load</div>
          <div className="text-lg font-bold mt-1">{(perMember.reduce((s, p) => s + p.loadFactor, 0) / Math.max(1, perMember.length)).toFixed(2)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
          <div className="text-sm font-bold text-white mb-3">Load Factors</div>
          <div className="space-y-3">
            {perMember.map((p) => (
              <div key={(p.member as any).id} className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="text-sm font-semibold">{(p.member as any).name || (p.member as any).user_id || p.member.id}</div>
                  <div className="text-xs text-zinc-400">Tasks: {p.assignedCount} — Proefficiency: {p.proefficiency}</div>
                </div>
                <div className="w-44 flex-shrink-0">
                  <Gauge value={p.loadFactor} max={12} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
          <div className="text-sm font-bold text-white mb-3">Load Calculation Note</div>
          <div className="text-xs text-zinc-400 space-y-2">
            <div>
              Formula: <span className="font-mono text-zinc-200">Load Factor = (Weight × Urgency) / Capacity × Proefficiency</span>
            </div>
            <div>
              - <strong>Weight</strong>: sum of assigned task estimated hours for the teammate.
            </div>
            <div>
              - <strong>Urgency</strong>: heuristic based on nearest deadline (≤1d → 1.5, ≤3d → 1.25, else 1.0).
            </div>
            <div>
              - <strong>Capacity</strong>: number of joined team participants.
            </div>
            <div>
              - <strong>Proefficiency</strong>: multiplier derived from skill level (Beginner 0.85, Intermediate 1.0, Advanced 1.15).
            </div>
            <div className="mt-3 text-zinc-300">
              Interpretation: higher load indicates higher risk of overload and potential burnout. Use this panel to rebalance assignments.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
