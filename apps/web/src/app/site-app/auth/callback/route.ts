import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { acceptMyInvitations } from '@eds/domain-identity';
import { createLogger } from '@eds/observability';
import { runAs } from '@/lib/db.server';
import { hostConfig, originFor } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase.server';

// Completes an emailed link and always lands on this host. Invitation and magic links arrive
// as a token hash (the Supabase email templates point here); PKCE links arrive as a code.
// No caller-supplied redirect target is honoured. Invited owners go on to set a password.

const log = createLogger({ service: 'web.auth' });
const OTP_TYPES = new Set<EmailOtpType>(['invite', 'magiclink', 'email', 'recovery', 'signup']);

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailOtpType | null;
  // request.url carries the internal rewritten host, so redirects use the configured app host.
  const appOrigin = originFor(hostConfig().appHost);
  const failed = new URL('/sign-in?error=link', appOrigin);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.redirect(failed);

  let userId: string | undefined;
  if (tokenHash && type && OTP_TYPES.has(type)) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) return NextResponse.redirect(failed);
    userId = data.user?.id;
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(failed);
    userId = data.user?.id;
  } else {
    return NextResponse.redirect(failed);
  }

  if (userId) {
    try {
      await runAs({ kind: 'user', userId, aal: 'aal1' }, acceptMyInvitations);
    } catch (error) {
      // The session is valid either way; acceptance is retried at the next sign-in.
      log.error('invitation_accept_failed', { error: error instanceof Error ? error.message : String(error) });
    }
  }
  const next = type === 'invite' || type === 'recovery' ? '/welcome' : '/';
  return NextResponse.redirect(new URL(next, appOrigin));
}
