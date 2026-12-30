"use client";

import React from "react";
import { useEstimate } from "@/components/common/EstimateContext";
import { ScenarioPickerBar } from "@/components/common/ScenarioPickerBar";
import { PageHeader } from "@/components/common/UiPrimitives";
import { RecommendationView } from "@/components/recommendations/RecommendationView";

export default function RecommendationsPage() {
  const { activeEstimate } = useEstimate();

  return (
    <div>
      <PageHeader
        title="Cloud Recommendations"
        description="Deterministic, rule-based service model (IaaS/PaaS/SaaS) and deployment model (Public/Private/Hybrid/Community) advice with transparent explanations."
      />
      <ScenarioPickerBar pageTitle="Recommendations" />
      {activeEstimate && <RecommendationView estimate={activeEstimate} />}
    </div>
  );
}
