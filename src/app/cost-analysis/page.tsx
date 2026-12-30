"use client";

import React from "react";
import { useEstimate } from "@/components/common/EstimateContext";
import { ScenarioPickerBar } from "@/components/common/ScenarioPickerBar";
import { PageHeader } from "@/components/common/UiPrimitives";
import { CostAnalysisView } from "@/components/cost/CostAnalysisView";

export default function CostAnalysisPage() {
  const { activeEstimate, activeScenarioId } = useEstimate();

  return (
    <div>
      <PageHeader
        title="Monthly Cost Calculator"
        description="Side-by-side comparison of On-Demand IaaS, Reserved IaaS, PaaS, SaaS, and On-Premise using the ABES Cloud Rate Card — plus Mixed Cloud optimisation, Break-Even Analysis, and PDF reporting."
      />
      <ScenarioPickerBar pageTitle="Cost Analysis" />
      {activeEstimate && (
        <CostAnalysisView estimate={activeEstimate} scenarioId={activeScenarioId} />
      )}
    </div>
  );
}
