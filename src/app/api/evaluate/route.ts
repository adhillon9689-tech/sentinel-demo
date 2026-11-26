import { NextResponse } from 'next/server';
import { store, Decision } from '../store';

export async function GET() {
  return NextResponse.json({ matrix: store.matrix, logs: store.logs });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  if (body.type === 'RULE') {
    store.matrix[body.agent][body.action] = body.val;
  } else if (body.type === 'APPROVAL') {
    store.logs = store.logs.map(l =>
      l.id === body.id ? { ...l, approvalStatus: body.outcome, reason: `${l.reason} [${body.outcome} by Admin]` } : l
    );
  }
  return NextResponse.json({ matrix: store.matrix, logs: store.logs });
}

export async function POST(request: Request) {
  const { agentName, action } = await request.json();
  if (!agentName || !action) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

  const decision: Decision = store.matrix[agentName]?.[action] || 'BLOCK';
  const reason = decision === 'ALLOW' ? 'Permitted by Sentinel policy.' : decision === 'REQUIRE_APPROVAL' ? 'Paused: Requires human supervisor sign-off.' : 'Blocked: Action forbidden by Sentinel policy.';
  const entry = {
    id: `evt_${Date.now().toString().slice(-4)}`,
    agentName,
    action,
    decision,
    reason,
    timestamp: new Date().toLocaleTimeString('en-GB'),
    approvalStatus: decision === 'REQUIRE_APPROVAL' ? ('PENDING' as const) : undefined,
  };
  store.logs = [entry, ...store.logs];
  return NextResponse.json(entry);
}
