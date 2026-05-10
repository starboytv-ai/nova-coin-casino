
revoke execute on function public.apply_game_result(text, bigint, bigint, text) from public, anon;
grant execute on function public.apply_game_result(text, bigint, bigint, text) to authenticated;

revoke execute on function public.claim_daily_reward() from public, anon;
grant execute on function public.claim_daily_reward() to authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
