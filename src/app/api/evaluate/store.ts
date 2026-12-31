import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export type Decision = 'ALLOW' | 'BLOCK' | 'REQUIRE_APPROVAL';

export const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const rateLimits = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(tenantId: string): boolean {
  const now = Date.now();
  const record = rateLimits.get(tenantId);
  if (!record || now > record.resetAt) {
    rateLimits.set(tenantId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (record.count >= 60) return false;
  record.count += 1;
  return true;
}

export async function authenticateRequest(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const { data: { user } } = await supabase.auth.getUser(token);
    if (user) {
      const { data: tenant } = await supabase
        .from('tenants')
        .select('id, name, api_key_prefix')
        .eq('owner_user_id', user.id)
        .maybeSingle();
      if (tenant) return { ...tenant, userId: user.id };
      return { id: null, name: null, api_key_prefix: null, userId: user.id };
    }
  }

  const apiKey = request.headers.get('x-api-key');
  if (!apiKey) return null;
  const hash = crypto.createHash('sha256').update(apiKey).digest('hex');
  const { data } = await supabase
    .from('tenants')
    .select('id, name, api_key_prefix')
    .eq('api_key_hash', hash)
    .maybeSingle();
  return data ? { ...data, userId: null } : null;
}
