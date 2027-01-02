import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// The SSR browser client stores sessions in cookies so Next.js middleware
// can verify the same session before serving protected routes.
export const supabase = createBrowserClient(supabaseUrl, supabaseKey);
