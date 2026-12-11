import { NextResponse } from 'next/server';
import { checkSupabaseHealth } from '@/lib/supabase-health.js';

export const dynamic = 'force-dynamic';

/** Lightweight process and Supabase readiness endpoint; exposes no keys, URLs, or user data. */
export async function GET() {
  const supabase = await checkSupabaseHealth();
  return NextResponse.json(
    {
      status: 'ok',
      service: 'maharaj-ji-ram-jyoti',
      application: 'healthy',
      supabase,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
