export interface Agent {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'deactivated';
  createdAt: string;
  approvedCapabilities: string[];
}

export interface AuditLogEntry {
  id: string;
  agentName: string;
  action: string;
  decision: 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';
  reason: string;
  timestamp: string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export const MOCK_AGENTS: Agent[] = [
  { id: "agt_01", name: "CustomerSupportBot", description: "Handles Tier-1 customer support requests and FAQ answers.", status: "active", createdAt: "2026-10-15", approvedCapabilities: ["Read approved FAQ", "Draft customer replies"] },
  { id: "agt_02", name: "ResearchAssistant", description: "Analyzes industry trends and compiles market research summaries.", status: "active", createdAt: "2026-10-20", approvedCapabilities: ["Read industry briefs", "Create internal reports"] },
  { id: "agt_03", name: "OperationsAgent", description: "Automates multi-system processes and file management.", status: "deactivated", createdAt: "2026-10-28", approvedCapabilities: ["Sync internal records"] }
];

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  { id: "evt_101", agentName: "CustomerSupportBot", action: "Read approved FAQ document", decision: "ALLOW", reason: "Requested task matches pre-approved agent capabilities profile.", timestamp: "12:24:15" },
  { id: "evt_102", agentName: "CustomerSupportBot", action: "Export all customer financial records", decision: "BLOCK", reason: "Critical violation: Agent lacks administrative clearance to export bulk user data.", timestamp: "12:25:02" },
  { id: "evt_103", agentName: "OperationsAgent", action: "Send email broadcast to client list", decision: "REQUIRE_APPROVAL", reason: "Policy threshold triggered: External communication actions require mandatory human supervisor sign-off.", timestamp: "12:26:40" }
];
