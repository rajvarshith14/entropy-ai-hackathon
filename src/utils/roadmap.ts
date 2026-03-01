import { TeamMember, TeammateRoadmap, RoadmapStep } from '../types';

// simplistic stub that creates role-specific phase steps per member and marks first as current
export function generatePersonalRoadmaps(
  problemStatement: string,
  members: TeamMember[]
): Record<string, TeammateRoadmap> {
  const rolePhases: Record<string, string[]> = {
    Frontend: ['Design UI', 'Build Components', 'Integrate API', 'Polish UX'],
    Backend: ['Architect APIs', 'Implement Services', 'Database Integration', 'Performance Tuning'],
    AI: ['Research Models', 'Train/Deploy', 'Integrate Pipelines', 'Evaluate Results'],
    Design: ['Create Mockups', 'Design Assets', 'Review & Iterate', 'Finalize Visuals'],
    'Full Stack': ['Plan Full Flow', 'Build Features', 'Connect Front/Back', 'Optimize & Test'],
    Presentation: ['Outline Story', 'Build Slides', 'Rehearse Demo', 'Finalize Delivery'],
  };

  const result: Record<string, TeammateRoadmap> = {};
  members.forEach((m) => {
    const phases = rolePhases[m.role] || ['Understanding', 'Build Core', 'Integration', 'Demo Prep'];

    const steps: RoadmapStep[] = phases.map((phase, idx) => ({
      id: `${m.id}-phase-${idx + 1}`,
      title: `Phase ${idx + 1} — ${phase}`,
      description: `AI-generated phase (${phase}) for ${m.role || 'member'}.`,
      status: idx === 0 ? 'not-started' : 'not-started',
      isCurrent: idx === 0,
    }));

    result[m.id] = {
      memberId: m.id,
      steps,
      summary: m.role
        ? `Lead ${m.role} work based on problem statement.`
        : 'Contribution roadmap (assign role to customize)',
    };
  });
  return result;
}

// stub subscribing to roadmap progress; returns unsubscribe function
export function subscribeToRoadmapProgress(
  teamId: string,
  cb: (roadmaps: Record<string, TeammateRoadmap>) => void
) {
  // TODO: wire up real-time events (e.g. Supabase) to call cb when someone updates
  // for now this is a no-op and immediately returns empty unsubscribe
  return () => {};
}

// stub integration hook
export function updateBurnoutFromRoadmapProgress(
  memberId: string,
  stepId: string,
  status: string
) {
  // TODO: connect with burnout meter logic when available
  console.log('burnout update for', memberId, stepId, status);
}
