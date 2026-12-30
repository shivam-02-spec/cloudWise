import React from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  Calculator,
  Cloud,
  GitBranch,
  IndianRupee,
  Layers,
  Server,
} from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/common/UiPrimitives";
import {
  ADDITIONAL_COSTS,
  IAAS_VMS,
  ON_PREMISE_CONFIG,
  PAAS_CONFIG,
  RESERVED_IAAS,
  SAAS_CONFIG,
  SYSTEM_PARAMS,
} from "@/config/cloudConfig";
import { formatINR } from "@/lib/utils";

export default function HowWeDecidePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="How We Decide"
        description="Complete documentation of every cloud service model, deployment model, recommendation rule, cost formula, and elasticity simulation algorithm powering CloudWise — pulled live from src/config/cloudConfig.ts."
        actions={
          <Link
            href="/workload"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Try With Your Workload
          </Link>
        }
      />

      {/* 1. Service Models */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">
            1. Cloud Service Models (IaaS, PaaS, SaaS)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="rounded-lg border border-slate-200 p-4 bg-slate-50">
            <Badge variant="navy">IaaS</Badge>
            <h3 className="mt-2 font-bold text-slate-900">
              Infrastructure as a Service
            </h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Provides raw virtual machines, storage, and networking. You manage the
              operating system, patches, runtime, and application code. Best for custom
              kernels, legacy software, or root-level requirements.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4 bg-blue-50/40">
            <Badge variant="blue">PaaS</Badge>
            <h3 className="mt-2 font-bold text-slate-900">Platform as a Service</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Managed runtime where you deploy your application code and the provider
              handles OS patching, scaling, and load balancing. Ideal for startups and
              web apps that need speed without server administration.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4 bg-emerald-50/40">
            <Badge variant="green">SaaS</Badge>
            <h3 className="mt-2 font-bold text-slate-900">Software as a Service</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Ready-to-use software consumed over the browser or API on a per-user
              subscription. The provider manages everything from hardware to application
              upgrades.
            </p>
          </div>
        </div>
      </Card>

      {/* 2. Deployment Models */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Cloud className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">
            2. Cloud Deployment Models
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600">
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="font-bold text-slate-900 text-sm mb-1">Public Cloud</p>
            <p>
              Multi-tenant infrastructure owned by a cloud provider. Pay-as-you-go, zero
              hardware CapEx, instant elasticity.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="font-bold text-slate-900 text-sm mb-1">Private Cloud</p>
            <p>
              Dedicated infrastructure operated exclusively for one organisation (e.g., on
              campus). Maximum control and strict data residency.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="font-bold text-slate-900 text-sm mb-1">Hybrid Cloud</p>
            <p>
              Combines Private Cloud for sensitive data with Public Cloud bursting for
              unpredictable or spiky traffic.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="font-bold text-slate-900 text-sm mb-1">Community Cloud</p>
            <p>
              Shared among partner organisations (such as a university consortium) with
              shared security and compliance policies.
            </p>
          </div>
        </div>
      </Card>

      {/* 3. Deterministic Rules */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <GitBranch className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">
            3. Deterministic Recommendation Rules
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Rule ID</th>
                <th className="px-4 py-2.5">Condition</th>
                <th className="px-4 py-2.5">Outcome</th>
                <th className="px-4 py-2.5">Why</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-S1</td>
                <td className="px-4 py-3"><code>osControlRequired == true</code></td>
                <td className="px-4 py-3"><Badge variant="navy">IaaS</Badge></td>
                <td className="px-4 py-3">Only IaaS gives root/OS-level access.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-S2</td>
                <td className="px-4 py-3">
                  <code>osControlRequired == false &amp;&amp; appType == &apos;consume&apos;</code>
                </td>
                <td className="px-4 py-3"><Badge variant="green">SaaS</Badge></td>
                <td className="px-4 py-3">Ready-made software minimises ops effort.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-S3</td>
                <td className="px-4 py-3">
                  <code>osControlRequired == false &amp;&amp; appType == &apos;deploy&apos;</code>
                </td>
                <td className="px-4 py-3"><Badge variant="blue">PaaS</Badge></td>
                <td className="px-4 py-3">Deploy custom code without managing OS.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-D1</td>
                <td className="px-4 py-3">
                  <code>dataOnCampus == true &amp;&amp; sharedConsortium == true</code>
                </td>
                <td className="px-4 py-3">Community Cloud</td>
                <td className="px-4 py-3">Shared campus governance &amp; residency.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-D2</td>
                <td className="px-4 py-3">
                  <code>
                    dataOnCampus == true &amp;&amp; peak/avg &gt;= {SYSTEM_PARAMS.burstyRatioThreshold}x
                  </code>
                </td>
                <td className="px-4 py-3">Hybrid Cloud</td>
                <td className="px-4 py-3">Data stays on campus; bursts hit Public Cloud.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-D3</td>
                <td className="px-4 py-3">
                  <code>
                    dataOnCampus == true &amp;&amp; peak/avg &lt; {SYSTEM_PARAMS.burstyRatioThreshold}x
                  </code>
                </td>
                <td className="px-4 py-3">Private Cloud</td>
                <td className="px-4 py-3">Steady traffic fits dedicated on-campus hardware.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-D4</td>
                <td className="px-4 py-3">
                  <code>dataOnCampus == false &amp;&amp; sharedConsortium == true</code>
                </td>
                <td className="px-4 py-3">Community Cloud</td>
                <td className="px-4 py-3">Partner institutions share compliance needs.</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold">RULE-D5</td>
                <td className="px-4 py-3">
                  <code>dataOnCampus == false &amp;&amp; sharedConsortium == false</code>
                </td>
                <td className="px-4 py-3">Public Cloud</td>
                <td className="px-4 py-3">Maximum elasticity and zero upfront CapEx.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* 4. ABES Rate Card */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <IndianRupee className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-bold text-slate-900">
            4. ABES Cloud Rate Card &amp; System Parameters
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-slate-200 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 text-sm mb-2">IaaS Virtual Machines</h3>
            {IAAS_VMS.map((vm) => (
              <div key={vm.id} className="flex justify-between">
                <span>
                  {vm.name} ({vm.vcpu} vCPU, {vm.ramGb} GB, {vm.capacityRps} RPS)
                </span>
                <span className="font-semibold tabular-nums">₹{vm.hourlyRate}/hr</span>
              </div>
            ))}
            <div className="pt-2 border-t border-slate-100 flex justify-between text-blue-700 font-medium">
              <span>Reserved IaaS Discount</span>
              <span>
                {RESERVED_IAAS.discountRate * 100}% off × {RESERVED_IAAS.billedHours} hrs
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 text-sm mb-2">
              Other Models &amp; Shared Costs
            </h3>
            <div className="flex justify-between">
              <span>PaaS ({PAAS_CONFIG.capacityRps} RPS/instance)</span>
              <span className="font-semibold">₹{PAAS_CONFIG.hourlyRatePerInstance}/hr</span>
            </div>
            <div className="flex justify-between">
              <span>SaaS (unlimited capacity)</span>
              <span className="font-semibold">
                ₹{SAAS_CONFIG.monthlyRatePerUser}/user/mo
              </span>
            </div>
            <div className="flex justify-between">
              <span>On-Premise CapEx ({ON_PREMISE_CONFIG.capacityRpsPerServer} RPS)</span>
              <span className="font-semibold">
                {formatINR(ON_PREMISE_CONFIG.hardwareCostPerServer)} ÷{" "}
                {ON_PREMISE_CONFIG.amortizationMonths} mo
              </span>
            </div>
            <div className="flex justify-between">
              <span>On-Premise Power &amp; Upkeep</span>
              <span className="font-semibold">
                {formatINR(ON_PREMISE_CONFIG.monthlyUpkeepPerServer)}/server/mo
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100">
              <span>Storage / Data Transfer Out</span>
              <span className="font-semibold">
                ₹{ADDITIONAL_COSTS.storagePerGbMonth}/GB-mo · ₹
                {ADDITIONAL_COSTS.transferOutPerGb}/GB
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* 5. Formulas & Worked Examples */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              5. Cost Formulas &amp; VM Selection
            </h2>
          </div>
          <div className="space-y-2 text-xs text-slate-700 font-mono bg-slate-50 border border-slate-200 rounded-lg p-4">
            <p>Storage = Storage_GB × ₹{ADDITIONAL_COSTS.storagePerGbMonth}</p>
            <p>Transfer = Transfer_GB × ₹{ADDITIONAL_COSTS.transferOutPerGb}</p>
            <p>SaaS = Users × ₹{SAAS_CONFIG.monthlyRatePerUser} + Storage + Transfer</p>
            <p>
              Reserved_IaaS = N × VM_Rate × {RESERVED_IAAS.billedHours} ×{" "}
              {RESERVED_IAAS.priceMultiplier} + Storage + Transfer
            </p>
            <p>On_Demand_IaaS = Σ(Inst_h × 30) × VM_Rate + Storage + Transfer</p>
            <p>PaaS = Σ(Inst_h × 30) × ₹{PAAS_CONFIG.hourlyRatePerInstance} + Storage + Transfer</p>
            <p>
              On_Prem = N × (₹2,40,000/36 + ₹3,000) + Storage + Transfer
            </p>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>VM Selection:</strong> Because Small (100 RPS, ₹4/hr), Medium (200 RPS,
            ₹8/hr), and Large (400 RPS, ₹16/hr) all cost ₹0.04 per raw RPS-hour, CloudWise
            evaluates all three across your full 24-hour curve using ceiling division at
            70% target utilisation and picks the tier with the lowest monthly compute cost
            (ties broken by fewest peak instances).
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">
              6. Elasticity, Delay &amp; SLA Breach Math
            </h2>
          </div>
          <div className="space-y-2 text-xs text-slate-700 font-mono bg-slate-50 border border-slate-200 rounded-lg p-4">
            <p>Effective_Cap = Capacity × {SYSTEM_PARAMS.targetUtilization}</p>
            <p>Required_h = MAX(1, CEIL(RPS_h / Effective_Cap))</p>
            <p>Available_0 = Required_0 (warm steady-state)</p>
            <p>Available_h = Required_(h − 1) for h ≥ 1 (1h boot delay)</p>
            <p>SLA_Breach = RPS_h &gt; Available_h × Effective_Cap</p>
            <p>Hard_Overload = RPS_h &gt; Available_h × Capacity</p>
            <p>Waste_% = ((Fixed_Hrs − Req_Hrs) / Fixed_Hrs) × 100</p>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Worked Example (PaaS = 150 RPS, 70% = 105 RPS):</strong> Suppose
            demand jumps from <code>80 RPS</code> at 11:00 to <code>260 RPS</code> at
            12:00. At 11:00 you need <code>CEIL(80/105) = 1</code> instance. At 12:00 you
            need <code>CEIL(260/105) = 3</code> instances, but due to the 1-hour scale-up
            delay only <code>1</code> instance is running (105 RPS effective / 150 RPS
            raw). Result: <strong>SLA Breach + Hard Overload at 12:00!</strong> By 13:00,
            all 3 instances are ready.
          </p>
        </Card>
      </div>

      {/* 7. Key Concepts */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            7. Core Cloud Concepts Explained
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
            <p className="font-semibold text-slate-900 mb-1">Elasticity vs Scalability</p>
            <p>
              <strong>Scalability</strong> is a system&apos;s ability to handle higher load
              by adding resources. <strong>Elasticity</strong> is automatically growing
              and shrinking capacity in real time as traffic rises and falls.
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
            <p className="font-semibold text-slate-900 mb-1">Target Utilisation (70%)</p>
            <p>
              Keeping average load at or below 70% reserves 30% headroom for micro-bursts,
              garbage collection pauses, and safe failover without degrading latency.
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
            <p className="font-semibold text-slate-900 mb-1">
              <Server className="h-3.5 w-3.5 inline mr-1" />
              Measured Service
            </p>
            <p>
              Cloud platforms meter exact instance-hours, GB-months of storage, and GB of
              egress so startups pay only for what they actually consume.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
