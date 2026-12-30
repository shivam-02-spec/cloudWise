"use client";

import React from "react";
import { useEstimate } from "@/components/common/EstimateContext";
import { ScenarioPickerBar } from "@/components/common/ScenarioPickerBar";
import { PageHeader } from "@/components/common/UiPrimitives";
import { ElasticityView } from "@/components/elasticity/ElasticityView";

export default function ElasticityPage() {
  const { activeEstimate, setActiveEstimate, activeScenarioId } = useEstimate();

  return (
    <div>
      <PageHeader
        title="Elasticity Simulator"
        description="Simulate 24-hour PaaS auto-scaling with 70% target utilisation and 1-hour scale-up delay. Track required vs available instances, SLA breach hours, waste percentage, and monthly savings."
      />
      <ScenarioPickerBar pageTitle="Elasticity Simulator" />
      {activeEstimate && (
        <ElasticityView
          estimate={activeEstimate}
          onTrafficUpdated={(updated) => setActiveEstimate(updated, activeScenarioId)}
        />
      )}
    </div>
  );
}
