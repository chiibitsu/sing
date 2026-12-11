-- Undo 20261211000400: back to 25 MB and any number of files per folder.
drop policy if exists "Singers add one clip to their own folder" on storage.objects;

create policy "Singers add clips to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'clips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

update storage.buckets set file_size_limit = 26214400 where id = 'clips';
