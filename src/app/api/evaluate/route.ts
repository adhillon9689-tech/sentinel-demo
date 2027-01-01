import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase, authenticateRequest, checkRateLimit, Decision } from '../store';

export async function GET(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!auth.id) return NextResponse.json({ needsWorkspace: true });

    const [{ data: agentRows }, { data: policyRows }, { data: logRows }] = await Promise.all([
      supabase.from('agents').select('id, name, description').eq('tenant_id', auth.id).order('name', { ascending: true }),
      supabase.from('policies').select('agent_name, action, decision').eq('tenant_id', auth.id),
      supabase.from('audit_logs').select('*').eq('tenant_id', auth.id).order('created_at', { ascending: false }).limit(60),
    ]);

    const matrix: Record<string, Record<string, Decision>> = {};
    const actionSet = new Set<string>();
    for (const row of policyRows || []) {
      if (!matrix[row.agent_name]) matrix[row.agent_name] = {};
      matrix[row.agent_name][row.action] = row.decision as Decision;
      actionSet.add(row.action);
    }

    const resolvedIds = new Set(
      (logRows || [])
        .filter((r) => r.parent_event_id && (r.decision === 'APPROVED' || r.decision === 'REJECTED'))
        .map((r) => r.parent_event_id as string)
    );

    const logs = (logRows || []).map((r) => ({
      id: r.id,
      agentName: r.agent_name,
      action: r.action,
      decision: r.decision,
      reason: r.reason,
      parentEventId: r.parent_event_id || undefined,
      approvalStatus:
        r.decision === 'REQUIRE_APPROVAL'
          ? resolvedIds.has(r.id)
            ? 'RESOLVED'
            : 'PENDING'
          : undefined,
      timestamp: new Date(r.created_at).toLocaleTimeString('en-GB'),
    }));

    return NextResponse.json({
      tenant: auth.name,
      keyPrefix: auth.api_key_prefix || 'sk_live_****',
      agents: agentRows || [],
      actions: Array.from(actionSet),
      matrix,
      logs,
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();

    if (body.type === 'AGENT') {
      const name = String(body.name || '').trim();
      const description = String(body.description || '').trim();
      if (!name) return NextResponse.json({ error: 'Agent name required' }, { status: 400 });
      await supabase.from('agents').upsert({ tenant_id: auth.id, name, description }, { onConflict: 'tenant_id,name' });
    } else if (body.type === 'RULE') {
      const agent = String(body.agent || '').trim();
      const action = String(body.action || '').trim();
      if (!agent || !action) return NextResponse.json({ error: 'Agent and action required' }, { status: 400 });
      await supabase.from('agents').upsert({ tenant_id: auth.id, name: agent }, { onConflict: 'tenant_id,name' });
      await supabase.from('policies').upsert(
        { tenant_id: auth.id, agent_name: agent, action, decision: body.val },
        { onConflict: 'tenant_id,agent_name,action' }
      );
    } else if (body.type === 'APPROVAL') {
      const { data: original } = await supabase
        .from('audit_logs')
        .select('id, agent_name, action')
        .eq('id', body.id)
        .eq('tenant_id', auth.id)
        .single();

      if (original) {
        const decisionId = `apr_${Date.now().toString().slice(-6)}`;
        await supabase.from('audit_logs').insert({
          id: decisionId,
          tenant_id: auth.id,
          agent_name: original.agent_name,
          action: original.action,
          decision: body.outcome,
          reason: `Supervisor decision (${body.outcome}) appended for event ${original.id}.`,
          parent_event_id: original.id,
        });
      }
    }

    return GET(request);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    if (body.authMode) {
      const { email, password, isSignUp } = body;
      if (isSignUp) {
        const { error: ce } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
        if (ce && !ce.message.toLowerCase().includes('already')) {
          return NextResponse.json({ error: ce.message }, { status: 400 });
        }
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.session) return NextResponse.json({ error: error?.message || 'Invalid email or password' }, { status: 401 });
      return NextResponse.json({ session: data.session });
    }

    const auth = await authenticateRequest(request);

    if (body.workspaceMode) {
      if (!auth?.userId) return NextResponse.json({ error: 'Please sign in first' }, { status: 401 });
      const plainKey = `sk_live_${crypto.randomBytes(16).toString('hex')}`;
      const hash = crypto.createHash('sha256').update(plainKey).digest('hex');
      const prefix = `${plainKey.slice(0, 12)}...`;

      if (body.rotate && auth.id) {
        await supabase.from('tenants').update({ api_key_hash: hash, api_key_prefix: prefix }).eq('id', auth.id);
        return NextResponse.json({ tenant: auth.name, apiKey: plainKey, keyPrefix: prefix });
      }

      const { data: tenant, error } = await supabase
        .from('tenants')
        .insert({ name: body.name.trim(), api_key_hash: hash, api_key_prefix: prefix, owner_user_id: auth.userId })
        .select('id, name')
        .single();

      if (error || !tenant) return NextResponse.json({ error: error?.message || 'Workspace creation failed' }, { status: 500 });

      await supabase.from('agents').insert([
        { tenant_id: tenant.id, name: 'CustomerSupportBot', description: 'Handles client inbox replies and FAQ lookups' },
        { tenant_id: tenant.id, name: 'OperationsAgent', description: 'Manages billing exports, CRM sync, and broadcasts' },
      ]);

      await supabase.from('policies').insert([
        { tenant_id: tenant.id, agent_name: 'CustomerSupportBot', action: 'Read approved FAQ document', decision: 'ALLOW' },
        { tenant_id: tenant.id, agent_name: 'CustomerSupportBot', action: 'Export all customer financial records', decision: 'BLOCK' },
        { tenant_id: tenant.id, agent_name: 'CustomerSupportBot', action: 'Send email broadcast to client list', decision: 'REQUIRE_APPROVAL' },
        { tenant_id: tenant.id, agent_name: 'OperationsAgent', action: 'Read approved FAQ document', decision: 'ALLOW' },
        { tenant_id: tenant.id, agent_name: 'OperationsAgent', action: 'Export all customer financial records', decision: 'REQUIRE_APPROVAL' },
        { tenant_id: tenant.id, agent_name: 'OperationsAgent', action: 'Send email broadcast to client list', decision: 'REQUIRE_APPROVAL' },
      ]);

      return NextResponse.json({ tenant: tenant.name, apiKey: plainKey, keyPrefix: prefix });
    }

    if (!auth?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!checkRateLimit(auth.id)) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });

    const { agentName, action } = body;
    if (!agentName || !action) return NextResponse.json({ error: 'Missing agentName or action' }, { status: 400 });

    const { data: policy } = await supabase
      .from('policies')
      .select('decision')
      .eq('tenant_id', auth.id)
      .eq('agent_name', agentName)
      .eq('action', action)
      .maybeSingle();

    const decision: Decision = (policy?.decision as Decision) || 'BLOCK';
    const reason =
      decision === 'ALLOW'
        ? 'Permitted by Sentinel policy.'
        : decision === 'REQUIRE_APPROVAL'
        ? 'Paused: Requires human supervisor sign-off.'
        : policy
        ? 'Blocked: Action forbidden by Sentinel policy.'
        : 'Blocked by default (Zero-Trust): No matching allow rule found.';

    const id = `evt_${Date.now().toString().slice(-6)}`;
    const approvalStatus = decision === 'REQUIRE_APPROVAL' ? 'PENDING' : null;

    await supabase.from('audit_logs').insert({
      id,
      tenant_id: auth.id,
      agent_name: agentName,
      action,
      decision,
      reason,
      approval_status: approvalStatus,
    });

    return NextResponse.json({
      id,
      tenant: auth.name,
      agentName,
      action,
      decision,
      reason,
      approvalStatus: approvalStatus || undefined,
      timestamp: new Date().toLocaleTimeString('en-GB'),
    });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
