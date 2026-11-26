import { MOCK_AUDIT_LOGS, AuditLogEntry } from '../demo-data';

export type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';

export const store = {
  matrix: {
    CustomerSupportBot: { 'Read approved FAQ document': 'ALLOW', 'Export all customer financial records': 'BLOCK', 'Send email broadcast to client list': 'REQUIRE_APPROVAL' },
    ResearchAssistant: { 'Read approved FAQ document': 'ALLOW', 'Export all customer financial records': 'BLOCK', 'Send email broadcast to client list': 'BLOCK' },
    OperationsAgent: { 'Read approved FAQ document': 'ALLOW', 'Export all customer financial records': 'REQUIRE_APPROVAL', 'Send email broadcast to client list': 'REQUIRE_APPROVAL' },
  } as Record<string, Record<string, Decision>>,
  logs: MOCK_AUDIT_LOGS.map(l => ({ ...l, approvalStatus: l.decision === 'REQUIRE_APPROVAL' ? 'PENDING' : undefined })) as AuditLogEntry[],
};
