import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase, authenticateRequest, checkRateLimit, Decision } from '../store';

export async function GET(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!auth.id) return NextResponse.json({ needsWorkspace: true });

    const [{ data: policyRows }, { data: logRows }] = await Promise.all([
      supabase.from('policies').select('agent_name, action, decision').eq('tenant_id', auth.id),
      supabase.from('audit_logs').select('*').eq('tenant_id', auth.id).order('created_at', { ascending: false }).limit(50),
    ]);

    const matrix: Record<string, Record<string, Decision>> = {};
    for (const row of policyRows || []) {
      if (!matrix[row.agent_name]) matrix[row.agent_name] = {};
      matrix[row.agent_name][row.action] = row.decision as Decision;
    }

    const logs = (logRows || []).map((r) => ({
      id: r.id,
      agentName: r.agent_name,
      action: r.action,
      decision: r.decision,
      reason: r.reason,
      approvalStatus: r.approval_status || undefined,
      timestamp: new Date(r.created_at).toLocaleTimeString('en-GB'),
    }));

    return NextResponse.json({ tenant: auth.name, keyPrefix: auth.api_key_prefix || 'sk_live_****', matrix, logs });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (body.type === 'RULE') {
      await supabase.from('policies').upsert(
        { tenant_id: auth.id, agent_name: body.agent, action: body.action, decision: body.val },
        { onConflict: 'tenant_id,agent_name,action' }
      );
    } else if (body.type === 'APPROVAL') {
      const { data: existing } = await supabase.from('audit_logs').select('reason').eq('id', body.id).eq('tenant_id', auth.id).single();
      if (existing) {
        await supabase.from('audit_logs').update({ approval_status: body.outcome, reason: `${existing.reason} [${body.outcome} by Admin]` }).eq('id', body.id).eq('tenant_id', auth.id);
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
        const { error: ce } = await supabase.auth.admin.createUser({ email, password, email_confirm: true }); if (ce && !ce.message.includes("already")) return NextResponse.json({ error: "CreateUser: " + ce.message }, { status: 400 });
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

      await supabase.from('policies').insert([
        { tenant_id: tenant.id, agent_name: 'CustomerSupportBot', action: 'Read approved FAQ document', decision: 'ALLOW' },
        { tenant_id: tenant.id, agent_name: 'CustomerSupportBot', action: 'Export all customer financial records', decision: 'BLOCK' },
        { tenant_id: tenant.id, agent_name: 'CustomerSupportBot', action: 'Send email broadcast to client list', decision: 'REQUIRE_APPROVAL' },
        { tenant_id: tenant.id, agent_name: 'ResearchAssistant', action: 'Read approved FAQ document', decision: 'ALLOW' },
        { tenant_id: tenant.id, agent_name: 'ResearchAssistant', action: 'Export all customer financial records', decision: 'BLOCK' },
        { tenant_id: tenant.id, agent_name: 'ResearchAssistant', action: 'Send email broadcast to client list', decision: 'BLOCK' },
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

    const { data: policy } = await supabase.from('policies').select('decision').eq('tenant_id', auth.id).eq('agent_name', agentName).eq('action', action).single();
    const decision: Decision = (policy?.decision as Decision) || 'BLOCK';
    const reason = decision === 'ALLOW' ? 'Permitted by Sentinel policy.' : decision === 'REQUIRE_APPROVAL' ? 'Paused: Requires human supervisor sign-off.' : 'Blocked: Action forbidden by Sentinel policy.';
    const id = `evt_${Date.now().toString().slice(-5)}`;
    const approvalStatus = decision === 'REQUIRE_APPROVAL' ? 'PENDING' : null;

    await supabase.from('audit_logs').insert({ id, tenant_id: auth.id, agent_name: agentName, action, decision, reason, approval_status: approvalStatus });

    return NextResponse.json({ id, tenant: auth.name, agentName, action, decision, reason, approvalStatus: approvalStatus || undefined, timestamp: new Date().toLocaleTimeString('en-GB') });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
