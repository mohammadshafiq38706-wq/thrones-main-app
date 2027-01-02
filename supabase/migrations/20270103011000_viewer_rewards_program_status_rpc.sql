create or replace function public.get_viewer_rewards_program_status()
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_config public.thrones_reward_program_config%rowtype;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 select * into v_config from public.thrones_reward_program_config
 where program_key='viewer_rewards';
 return jsonb_build_object(
   'enabled',coalesce(v_config.enabled,false),
   'reward_per_1000_valid_views',coalesce(v_config.reward_per_1000_valid_views,10),
   'minimum_withdrawal',coalesce(v_config.minimum_withdrawal,3000),
   'eligible_content',coalesce(v_config.eligible_content,'shorts')
 );
end;
$$;
revoke all on function public.get_viewer_rewards_program_status() from public,anon;
grant execute on function public.get_viewer_rewards_program_status() to authenticated,service_role;
