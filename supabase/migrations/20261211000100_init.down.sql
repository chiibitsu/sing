-- Undo 20261211000100_init.sql. Empty the clips bucket in the dashboard first:
-- Supabase does not allow removing a bucket that still holds files.
drop policy if exists "Singers remove their own clip files" on storage.objects;
drop policy if exists "Singers see their own clip files" on storage.objects;
drop policy if exists "Singers add clips to their own folder" on storage.objects;
delete from storage.buckets where id = 'clips';

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.sign_singer(uuid, bigint);
drop function if exists public.mark_outbid_seen();
drop function if exists public.delete_clip();
drop function if exists public.register_clip(text);
drop function if exists public.complete_profile(text, text, text);
drop function if exists public.handle_new_user();

drop table if exists public.ledger;
drop table if exists public.clips;
drop table if exists public.profiles;
