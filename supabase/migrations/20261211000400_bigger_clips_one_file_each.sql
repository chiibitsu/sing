-- Two changes to clip storage, both found by testing on the live site.
--
-- 1. A real 30-second phone video did not fit in 25 MB. The limit is now
--    50 MB.
-- 2. A signed-in person could script any number of uploads into their own
--    folder. Now a folder holds one file at a time: delete, then add.
update storage.buckets set file_size_limit = 52428800 where id = 'clips';

drop policy if exists "Singers add clips to their own folder" on storage.objects;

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
