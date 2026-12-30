import React from "react";
import { PageHeader } from "@/components/common/UiPrimitives";
import { WorkloadForm } from "@/components/forms/WorkloadForm";

export default function WorkloadPage() {
  return (
    <div>
      <PageHeader
        title="Workload Input Form"
        description="Describe your startup's application, users, storage, transfer, and 24-hour request traffic. Inputs are validated on both frontend and backend before running calculations."
      />
      <WorkloadForm />
    </div>
  );
}
