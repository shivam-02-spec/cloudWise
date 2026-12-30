"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import type { EstimateResult, SavedScenario } from "@/types";

interface EstimateContextValue {
  /** Current in-session estimate calculated via POST /api/estimate. */
  activeEstimate: EstimateResult | null;
  /** Scenario ID if the active estimate came from or was saved to MongoDB. */
  activeScenarioId: string | null;
  setActiveEstimate: (estimate: EstimateResult, scenarioId?: string | null) => void;
  loadScenarioAsActive: (scenario: SavedScenario) => void;
  clearActiveEstimate: () => void;
}

const EstimateContext = createContext<EstimateContextValue | undefined>(undefined);

/**
 * Shares the currently analysed workload result across dashboard pages in memory.
 * Note: This is strictly transient React state — permanent saved scenarios are
 * always stored and fetched from MongoDB Atlas, never localStorage.
 */
export function EstimateProvider({ children }: { children: React.ReactNode }) {
  const [activeEstimate, setEstimateState] = useState<EstimateResult | null>(null);
  const [activeScenarioId, setScenarioIdState] = useState<string | null>(null);

  const setActiveEstimate = useCallback(
    (estimate: EstimateResult, scenarioId: string | null = null) => {
      setEstimateState(estimate);
      setScenarioIdState(scenarioId);
    },
    []
  );

  const loadScenarioAsActive = useCallback((scenario: SavedScenario) => {
    setEstimateState({
      workload: scenario.workload,
      recommendation: scenario.recommendation,
      costAnalysis: scenario.costAnalysis,
      elasticityAnalysis: scenario.elasticityAnalysis,
      generatedAt: scenario.generatedAt,
    });
    setScenarioIdState(scenario.id);
  }, []);

  const clearActiveEstimate = useCallback(() => {
    setEstimateState(null);
    setScenarioIdState(null);
  }, []);

  return (
    <EstimateContext.Provider
      value={{
        activeEstimate,
        activeScenarioId,
        setActiveEstimate,
        loadScenarioAsActive,
        clearActiveEstimate,
      }}
    >
      {children}
    </EstimateContext.Provider>
  );
}

export function useEstimate(): EstimateContextValue {
  const ctx = useContext(EstimateContext);
  if (!ctx) {
    throw new Error("useEstimate must be used inside EstimateProvider.");
  }
  return ctx;
}
