import React, { useState } from "react";
import { supabase } from "../lib/supabase";
import { cn } from "../utils/helpers";

interface JoinTeamProps {
  onJoined: (teamId: string) => void;
}

const ROLES = ['Frontend', 'Backend', 'AI', 'Design', 'Full Stack'] as const;

export default function JoinTeam({ onJoined }: JoinTeamProps) {

  const [code, setCode] = useState("");
  const [step, setStep] = useState<'code' | 'commit'>('code');
  const [teamId, setTeamId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<typeof ROLES[number] | ''>('');
  const [loading, setLoading] = useState(false);

  const handleVerifyCode = async () => {
    setLoading(true);
    const { data: team, error } = await supabase
      .from("teams")
      .select("id")
      .eq("invite_code", code.toUpperCase())
      .single();

    if (error || !team) {
      alert("Invalid invite code");
      setLoading(false);
      return;
    }

    setTeamId(team.id);
    setStep('commit');
    setLoading(false);
  };

  const handleCommit = async () => {
    if (!teamId) return;
    if (!name.trim()) {
      alert('Please enter your name');
      return;
    }
    if (!role) {
      alert('Please select a role');
      return;
    }
    setLoading(true);

    const { error: insertError } = await supabase
      .from("team_members")
      .insert([
        {
          team_id: teamId,
          user_id: name,
          role: role,
        }
      ]);

    if (insertError) {
      console.error(insertError);
      alert("Failed to join team");
      setLoading(false);
      return;
    }

    onJoined(teamId);
    setLoading(false);
  };

  return (
    <div className="fixed bottom-6 right-6 w-full max-w-sm px-4">
      <div className="bg-zinc-900/90 backdrop-blur-sm p-6 rounded-2xl shadow-lg">
        <h3 className="text-lg font-bold text-white mb-3">Join Existing Team</h3>

        {step === 'code' && (
          <div className="flex gap-2">
            <input
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-white uppercase placeholder:text-zinc-500"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Invite Code"
            />
            <button
              className="px-4 py-2 bg-indigo-600 rounded-xl text-white disabled:opacity-50"
              onClick={handleVerifyCode}
              disabled={loading || !code}
            >
              {loading ? "Checking..." : "Next"}
            </button>
          </div>
        )}

        {step === 'commit' && (
          <div className="space-y-4">
            <div>
              <label className="text-sm text-zinc-400">Name</label>
              <input
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <div className="text-sm text-zinc-400 mb-1">Select your role</div>
              <div className="flex flex-wrap gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRole(r)}
                    className={cn(
                      "px-3 py-1 rounded-full border",
                      role === r ? "bg-indigo-600 border-indigo-600 text-white" : "border-zinc-700 text-zinc-300"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="w-full px-4 py-2 bg-indigo-600 rounded-xl text-white disabled:opacity-50"
              onClick={handleCommit}
              disabled={loading}
            >
              {loading ? "Joining..." : "Join"}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}