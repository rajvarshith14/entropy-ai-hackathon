import React from 'react';

interface SettingsProps {
  showRoadmap: boolean;
  showRisk: boolean;
  onChange: (opts: { showRoadmap: boolean; showRisk: boolean }) => void;
}

export default function Settings({ showRoadmap, showRisk, onChange }: SettingsProps) {
  return (
    <div className="p-8">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold mb-2">Settings</h1>
        <p className="text-zinc-400 mb-6">Configure left navigation and workspace options.</p>

        <div className="space-y-4">
          <label className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
            <div>
              <div className="font-semibold">Show Roadmap in Navigation</div>
              <div className="text-xs text-zinc-400">Display the AI-generated Roadmap link once a problem statement exists.</div>
            </div>
            <input
              type="checkbox"
              checked={showRoadmap}
              onChange={(e) => onChange({ showRoadmap: e.target.checked, showRisk })}
            />
          </label>

          <label className="flex items-center justify-between bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4">
            <div>
              <div className="font-semibold">Show Risk Monitor</div>
              <div className="text-xs text-zinc-400">Toggle visibility of the Risk Monitor navigation item.</div>
            </div>
            <input
              type="checkbox"
              checked={showRisk}
              onChange={(e) => onChange({ showRoadmap, showRisk: e.target.checked })}
            />
          </label>

        </div>
      </div>
    </div>
  );
}
