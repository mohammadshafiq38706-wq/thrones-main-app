-- Defense in depth: explicitly deny direct API access to the private view ledger.
drop policy if exists video_view_events_no_client_access on private.video_view_events;
create policy video_view_events_no_client_access
on private.video_view_events
for all
to anon, authenticated
using (false)
with check (false);
