// Supabase Edge Function: invite-vendor
// Admin-only privileged endpoint to invite or promote a vendor account securely.
// Uses service role ONLY inside the Edge Function — never exposed to frontend.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify caller is an active admin
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await callerClient.auth.getUser();

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: profile } = await adminClient
      .from('profiles')
      .select('role, is_active')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin' || !profile.is_active) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { business_name, contact_name, email, phone, service_cities, specialties, notes } = await req.json();

    if (!business_name || !email || !phone) {
      return new Response(
        JSON.stringify({ error: 'business_name, email, and phone are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Invite auth user or locate existing profile
    let profileId: string | null = null;
    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existingProfile?.id) {
      profileId = existingProfile.id;
      await adminClient.from('profiles').update({ role: 'vendor' }).eq('id', profileId);
    } else {
      const { data: inviteData, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(email, {
        data: { name: contact_name || business_name, phone },
      });
      if (!inviteErr && inviteData?.user?.id) {
        profileId = inviteData.user.id;
        await adminClient.from('profiles').upsert({
          id: profileId,
          name: contact_name || business_name,
          email,
          phone,
          role: 'vendor',
        });
      }
    }

    const { data: vendor, error: vendorErr } = await adminClient
      .from('vendors')
      .insert({
        profile_id: profileId,
        business_name,
        contact_name: contact_name || business_name,
        email,
        phone,
        service_cities: Array.isArray(service_cities) && service_cities.length ? service_cities : ['Berhampur'],
        specialties: Array.isArray(specialties) ? specialties : [],
        notes: notes || '',
        status: profileId ? 'active' : 'invited',
      })
      .select()
      .single();

    if (vendorErr) {
      return new Response(JSON.stringify({ error: vendorErr.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ vendor }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
