import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase } from '../store';

export async function POST(request: Request) {
  const { name } = await request.json();
  if (!name || typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: 'Agency name is required' }, { status: 400 });
  }

  const plainKey = `sk_live_${crypto.randomBytes(16).toString('hex')}`;
  const hash = crypto.createHash('sha256').update(plainKey).digest('hex');

  const { data: tenant, error } = await supabase
    .from('tenants')
    .insert({ name: name.trim(), api_key_hash: hash })
    .select('id, name')
    .single();

  if (error || !tenant) {
    return NextResponse.json({ error: 'Failed to create workspace' }, { status: 500 });
  }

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

  return NextResponse.json({ tenant: tenant.name, apiKey: plainKey });
}
