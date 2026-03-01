// @ts-nocheck
import React, { useState, useEffect } from "react";
import SetupForm from "./components/SetupForm";
import Dashboard from "./components/Dashboard";
import JoinTeam from "./components/JoinTeam";
import { HackathonData } from "./types";
import { INITIAL_DATA } from "./constants";
import { supabase } from "./lib/supabase";

export default function App() {

  /* ===============================
      GLOBAL TEAM STATE
  =============================== */

  const [teamId, setTeamId] = useState<string | null>(null);
  const [data, setData] = useState<HackathonData | null>(null);
  const [loading, setLoading] = useState(false);

  /* ===============================
      TEAM CREATED (DEVICE 1)
  =============================== */

  const handleSetupComplete = (setupData: any) => {
    // SetupForm should return teamId after creation
    setTeamId(setupData.teamId);
  };

  /* ===============================
      TEAM JOINED (DEVICE 2)
  =============================== */

  const handleJoinTeam = (id: string) => {
    setTeamId(id);
  };

  /* ===============================
      LOAD TEAM FROM SUPABASE
  =============================== */

  useEffect(() => {

    if (!teamId) return;

    setLoading(true);

    const loadTeam = async () => {

      const { data: team, error } = await supabase
        .from("teams")
        .select("*")
        .eq("id", teamId)
        .single();

      if (error || !team) {
        console.error("Team load failed:", error);
        setLoading(false);
        return;
      }

      /*
        VERY IMPORTANT:
        HackathonData MUST contain teamId
        or TeamOverview realtime will fail
      */

      const updatedData: HackathonData = {
        teamId: team.id, // ⭐ FIXED
        inviteCode: team.invite_code ?? '',

        teamName: team.name ?? "Team",
        hackathonName: team.hackathon_name ?? "Hackathon",

        durationHours: team.duration_hours ?? 24,
        startTime: team.start_time ?? new Date().toISOString(),

        featureDescription: team.feature_description ?? "",

        // realtime members loaded separately
        members: [],

        // temporary tasks
        tasks: INITIAL_DATA.tasks,
      };

      setData(updatedData);
      setLoading(false);
    };

    loadTeam();

    /* ===============================
        REALTIME TEAM SYNC
    =============================== */

    const channel = supabase
      .channel(`team-${teamId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "teams",
          filter: `id=eq.${teamId}`,
        },
        () => {
          loadTeam();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };

  }, [teamId]);

  /* ===============================
      LOCAL DATA UPDATE
  =============================== */

  const handleUpdateData = (updated: HackathonData) => {
    setData(updated);
  };

  /* ===============================
      SCREEN FLOW
  =============================== */

  // No team yet
  if (!teamId) {
    return (
      <>
        <SetupForm onComplete={handleSetupComplete} />
        <JoinTeam onJoined={handleJoinTeam} />
      </>
    );
  }

  // Loading
  if (loading || !data) {
    return (
      <div style={{ padding: 40 }}>
        Connecting to Team Workspace...
      </div>
    );
  }

  // Workspace
  return (
    <Dashboard
      data={data}
      onUpdateData={handleUpdateData}
      teamId={teamId}
    />
  );
}