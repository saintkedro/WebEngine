import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase.server';

// Completes email confirmation (PKCE code exchange) and always lands on the
// dashboard of this host. No caller-supplied redirect target is honoured.

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const home = new URL('/', request.url);
  const failed = new URL('/sign-in', request.url);

  const supabase = await createSupabaseServerClient();
  if (!supabase || !code) return NextResponse.redirect(failed);

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(error ? failed : home);
}
