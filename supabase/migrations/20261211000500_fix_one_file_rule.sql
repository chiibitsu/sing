-- The one-file rule in the previous migration looked at the storage table
-- from inside that table's own rule, and the database refused every upload
-- ("infinite recursion detected in policy"). The check now lives in a small
-- function of its own, which the rule calls.
create function public.my_clip_folder_is_empty()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'clips'
      and split_part(o.name, '/', 1) = (select auth.uid())::text
  );
$$;

revoke all on function public.my_clip_folder_is_empty() from public, anon;
grant execute on function public.my_clip_folder_is_empty() to authenticated;

drop policy if exists "Singers add one clip to their own folder" on storage.objects;

create policy "Singers add one clip to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'clips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.my_clip_folder_is_empty()
  );
