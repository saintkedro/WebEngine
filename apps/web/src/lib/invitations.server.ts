import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { DeliveryOutcome } from '@eds/domain-workflow';
import { env, hostConfig, originFor } from './env.ts';

// Sends owner invitations through Supabase Auth, which creates the account and emails the link.
// The link lands on /auth/callback on the app host, where the session is created and the
// invitation accepted. Without the service role key nothing is sent, and the invitation stays
// "recorded": EDS Admin says so plainly instead of pretending it went out.

// The service role key is read here and nowhere else in the app (CI checks this).
function supabaseAdminConfig(): { url: string; serviceRoleKey: string } | null {
  const url = env().NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey || serviceRoleKey.length < 20) return null;
  return { url, serviceRoleKey };
}

export function invitationEmailConfigured(): boolean {
  return supabaseAdminConfig() !== null;
}

export interface DeliveryResult {
  outcome: DeliveryOutcome;
  /** Short, non-secret reason for staff, recorded with the invitation. */
  detail?: string;
}

export async function sendOwnerInvitation(email: string): Promise<DeliveryResult> {
  const config = supabaseAdminConfig();
  if (!config) return { outcome: 'failed', detail: 'Invitation email is not configured in this environment.' };

  const admin = createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${originFor(hostConfig().appHost)}/auth/callback`,
  });
  if (!error) return { outcome: 'sent' };
  if (error.code === 'email_exists' || /already been registered/i.test(error.message)) {
    return { outcome: 'existing_account', detail: 'This address already has an account; it is connected at next sign-in.' };
  }
  return { outcome: 'failed', detail: `Supabase Auth refused the invitation (${error.code ?? error.status ?? 'unknown'}).` };
}
