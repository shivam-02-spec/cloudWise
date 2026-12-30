"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { HACKATHON_META } from "@/config/cloudConfig";
import { formatINR, formatPercent } from "@/lib/utils";
import type { EstimateResult } from "@/types";

/**
 * BONUS C: Generates a downloadable PDF advisory report using jsPDF + autoTable.
 * Note: Uses "Rs." prefix in PDF text because default PDF Helvetica font does not
 * reliably include the Unicode ₹ glyph across all PDF viewers.
 */
function pdfMoney(value: number): string {
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
  return `Rs. ${formatted}`;
}

export function exportEstimateToPdf(estimate: EstimateResult, scenarioId?: string): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // ---- Header Banner ----
  doc.setFillColor(15, 23, 42); // Navy
  doc.rect(0, 0, pageWidth, 34, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("CLOUDWISE", 14, 15);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(191, 219, 254);
  doc.text(
    `${HACKATHON_META.subtitle}  |  ${HACKATHON_META.college} (${HACKATHON_META.course})`,
    14,
    22
  );
  doc.text(
    `Generated: ${new Date(estimate.generatedAt).toLocaleString("en-IN")}${scenarioId ? `  |  Scenario ID: ${scenarioId}` : ""}`,
    14,
    28
  );

  let y = 42;
  doc.setTextColor(15, 23, 42);

  // ---- Section 1: Workload Summary ----
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("1. Workload Profile", 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [["Parameter", "Value", "Parameter", "Value"]],
    body: [
      [
        "Application Name",
        estimate.workload.applicationName,
        "Users",
        estimate.workload.users.toLocaleString("en-IN"),
      ],
      [
        "Storage Required",
        `${estimate.workload.storageGb} GB`,
        "Data Transfer Out",
        `${estimate.workload.transferOutGb} GB / month`,
      ],
      [
        "OS-Level Control",
        estimate.workload.osControlRequired ? "Required" : "Not Required",
        "Data On Campus",
        estimate.workload.dataOnCampus ? "Yes (Strict)" : "No",
      ],
      [
        "Peak Traffic",
        `${estimate.recommendation.trafficStats.peakRps} RPS (at ${String(estimate.recommendation.trafficStats.peakHour).padStart(2, "0")}:00)`,
        "Average Traffic",
        `${estimate.recommendation.trafficStats.avgRps} RPS (${estimate.recommendation.trafficStats.peakToAvgRatio}x ratio)`,
      ],
    ],
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // ---- Section 2: Recommendations ----
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("2. Cloud Recommendations", 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [["Decision", "Recommended Model", "Rationale"]],
    body: [
      [
        "Service Model",
        estimate.recommendation.serviceModel,
        estimate.recommendation.serviceRationale,
      ],
      [
        "Deployment Model",
        estimate.recommendation.deploymentModel,
        estimate.recommendation.deploymentRationale,
      ],
    ],
    columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 36 } },
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // ---- Section 3: Five-Option Monthly Cost Comparison ----
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("3. Monthly Cost Comparison (ABES Cloud Rate Card)", 14, y);
  y += 3;

  autoTable(doc, {
    startY: y,
    theme: "striped",
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [["Option", "Compute", "Storage", "Transfer", "Total / Month", "Feasible"]],
    body: estimate.costAnalysis.options.map((opt) => [
      opt.id === estimate.costAnalysis.cheapestFeasibleOptionId
        ? `${opt.name} (Best)`
        : opt.name,
      pdfMoney(opt.computeCost),
      pdfMoney(opt.storageCost),
      pdfMoney(opt.transferCost),
      pdfMoney(opt.totalMonthlyCost),
      opt.feasible ? "Yes" : "No",
    ]),
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // ---- Section 4: Mixed Cloud & Break-Even Summary ----
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("4. Cost Optimisation Insights (Mixed Plan & Break-Even)", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  const mixed = estimate.costAnalysis.mixedCloudPlan;
  const breakEven = estimate.costAnalysis.breakEvenAnalysis;
  const mixedLines = doc.splitTextToSize(
    `Mixed Cloud Plan: ${mixed.explanation} Estimated total: ${pdfMoney(mixed.totalMonthlyCost)}/month (saves ${pdfMoney(mixed.savingsVsOnDemand)} vs On-Demand, ${pdfMoney(mixed.savingsVsReserved)} vs Reserved).`,
    pageWidth - 28
  );
  doc.text(mixedLines, 14, y);
  y += mixedLines.length * 4.5 + 3;

  const beLines = doc.splitTextToSize(
    `Break-Even Analysis: ${breakEven.summary.replaceAll("₹", "Rs. ")}`,
    pageWidth - 28
  );
  doc.text(beLines, 14, y);
  y += beLines.length * 4.5 + 7;

  // ---- Section 5: Elasticity Simulation ----
  if (y > 220) {
    doc.addPage();
    y = 20;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("5. Elasticity Simulation Summary (PaaS, 1-hr Scale-Up Delay)", 14, y);
  y += 3;

  const el = estimate.elasticityAnalysis;
  autoTable(doc, {
    startY: y,
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    head: [["Metric", "Value", "Metric", "Value"]],
    body: [
      [
        "Fixed Provisioned",
        `${el.fixedProvisionedInstances} instance(s)`,
        "Over-Provisioning Waste",
        formatPercent(el.overProvisioningWastePercent),
      ],
      [
        "Fixed Monthly Cost",
        pdfMoney(el.fixedMonthlyCost),
        "Dynamic Monthly Cost",
        pdfMoney(el.dynamicMonthlyCost),
      ],
      [
        "Monthly Scaling Savings",
        `${pdfMoney(el.monthlySavings)} (${formatPercent(el.savingsPercent)})`,
        "Target SLA Breach Hours",
        el.slaBreachCount > 0
          ? `${el.slaBreachCount} hr(s): ${el.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")}`
          : "None (0 hrs)",
      ],
      [
        "Hard Overload (>100%)",
        el.hardOverloadCount > 0 ? `${el.hardOverloadCount} hour(s)` : "None (0 hrs)",
        "Effective Cap / Instance",
        `${el.effectiveCapacityPerInstanceRps} RPS (70% of ${el.instanceCapacityRps})`,
      ],
    ],
  });

  // ---- Page 2: 24-Hour Traffic & Scaling Schedule ----
  doc.addPage();
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("6. 24-Hour Traffic & Scaling Schedule", 14, 18);

  autoTable(doc, {
    startY: 22,
    theme: "striped",
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    head: [["Hour", "Demand (RPS)", "Required", "Available", "Fixed", "Util %", "Status"]],
    body: el.hourlyData.map((row) => [
      row.hourLabel,
      String(row.demandRps),
      String(row.requiredInstances),
      String(row.availableInstances),
      String(row.fixedProvisionedInstances),
      `${row.utilizationPercent.toFixed(1)}%`,
      row.isHardOverload
        ? "HARD OVERLOAD"
        : row.isSlaBreach
          ? "SLA Breach"
          : "OK",
    ]),
  });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CloudWise Advisory Report  •  Cheapest Feasible: ${estimate.costAnalysis.cheapestFeasibleOptionName ?? "None"} (${estimate.costAnalysis.cheapestFeasibleCost !== null ? formatINR(estimate.costAnalysis.cheapestFeasibleCost).replace("₹", "Rs. ") : "N/A"}/mo)  •  Page ${i} of ${totalPages}`,
      14,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  const safeSlug = estimate.workload.applicationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`cloudwise-report-${safeSlug || "analysis"}.pdf`);
}
