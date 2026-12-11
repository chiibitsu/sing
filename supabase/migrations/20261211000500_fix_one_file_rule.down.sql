-- Undo 20261211000500: back to the rule from 000400 (which refuses every
-- upload; undo that one too if you go this far).
drop policy if exists "Singers add one clip to their own folder" on storage.objects;

create policy "Singers add one clip to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'clips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (
      select 1 from storage.objects existing
      where existing.bucket_id = 'clips'
        and (storage.foldername(existing.name))[1] = (select auth.uid())::text
    )
  );

drop function if exists public.my_clip_folder_is_empty();
