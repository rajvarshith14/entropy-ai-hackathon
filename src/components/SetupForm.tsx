import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2, Rocket, Users, Clock, Target } from 'lucide-react';
import { TeamMember, Role, SkillLevel, HackathonData } from '../types';
import { supabase } from "../lib/supabase";

interface SetupFormProps {
  onComplete: (data: HackathonData & { teamId: string; inviteCode: string }) => void;
}

const ROLES: Role[] = ['Frontend', 'Backend', 'AI', 'Design', 'Full Stack'];
const SKILLS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export default function SetupForm({ onComplete }: SetupFormProps) {

  const [teamName, setTeamName] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [duration, setDuration] = useState(24);
  const [startTime, setStartTime] = useState(new Date().toISOString().slice(0, 16));
  const [members, setMembers] = useState<Partial<TeamMember>[]>([
    { id: '1', name: '', role: 'Full Stack', skillLevel: 'Intermediate' }
  ]);
  const [featureDescription, setFeatureDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const addMember = () => {
    setMembers([
      ...members,
      { id: Math.random().toString(36).substring(2, 9), name: '', role: 'Full Stack', skillLevel: 'Intermediate' }
    ]);
  };

  const removeMember = (id: string) => {
    setMembers(members.filter(m => m.id !== id));
  };

  const updateMember = (id: string, field: keyof TeamMember, value: string) => {
    setMembers(members.map(m => m.id === id ? { ...m, [field]: value } : m));
  };

  const createTeamInDB = async () => {
    const inviteCode = Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase();

    const { data, error } = await supabase
      .from("teams")
      .insert([
        {
          name: teamName,
          invite_code: inviteCode,
          hackathon_name: hackathonName,
          duration_hours: duration,
          start_time: new Date(startTime).toISOString(),
          feature_description: featureDescription,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error(error);
      alert("Team creation failed");
      return null;
    }

    return { teamId: data.id, inviteCode };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const result = await createTeamInDB();

    if (!result) {
      setLoading(false);
      return;
    }

    onComplete({
      teamName,
      hackathonName,
      durationHours: duration,
      startTime: new Date(startTime).toISOString(),
      members: members as TeamMember[],
      tasks: [],
      featureDescription,
      teamId: result.teamId,
      inviteCode: result.inviteCode,
    });

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white py-12 px-4 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto"
      >
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent mb-4">
            Initialize Your Sprint
          </h1>
          <p className="text-zinc-400 text-lg">
            Set up your team and hackathon parameters.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">

          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-6 text-indigo-400">
              <Target size={20} />
              <h2 className="text-xl font-semibold text-white">Hackathon Details</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              <div>
                <label className="text-sm text-zinc-400">Team Name</label>
                <input
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-400">Hackathon Name</label>
                <input
                  required
                  value={hackathonName}
                  onChange={(e) => setHackathonName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-400">Duration (Hours)</label>
                <input
                  required
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2"
                />
              </div>

              <div>
                <label className="text-sm text-zinc-400">Start Time</label>
                <input
                  required
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2"
                />
              </div>
            </div>
          </section>

          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">Team Members</h2>
              <button type="button" onClick={addMember} className="text-indigo-400">
                <Plus size={16} /> Add
              </button>
            </div>

            {members.map((member) => (
              <div key={member.id} className="grid grid-cols-3 gap-4 mb-4">
                <input
                  required
                  value={member.name}
                  onChange={(e) => updateMember(member.id!, 'name', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded px-3 py-2"
                  placeholder="Name"
                />
                <select
                  value={member.role}
                  onChange={(e) => updateMember(member.id!, 'role', e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded px-3 py-2"
                >
                  {ROLES.map(r => <option key={r}>{r}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => removeMember(member.id!)}
                  disabled={members.length === 1}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </section>

          <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6">
            <label className="text-sm text-zinc-400">Feature Concept</label>
            <textarea
              required
              value={featureDescription}
              onChange={(e) => setFeatureDescription(e.target.value)}
              rows={4}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3"
            />
          </section>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 py-4 rounded-xl font-bold"
          >
            {loading ? "Creating Team..." : "🚀 Generate Sprint Plan"}
          </button>

        </form>
      </motion.div>
    </div>
  );
}