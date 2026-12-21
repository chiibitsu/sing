-- Undo 20261222000100: no more covers. The bucket can only be removed once
-- it is empty, so empty it from the Supabase dashboard first (Storage,
-- covers, select all, delete). Shared links go back to the plain picture.
drop policy if exists "Singers add their own cover" on storage.objects;
drop policy if exists "Singers see their own cover file" on storage.objects;
drop policy if exists "Singers remove their own cover" on storage.objects;
delete from storage.buckets where id = 'covers';
