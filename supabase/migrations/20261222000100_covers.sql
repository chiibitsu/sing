-- A cover picture for each singer: one still frame from their clip, shown
-- when their profile link is shared.
--
-- It lives in its own bucket, because the clips bucket takes video only.
-- Public to see. A singer can only put in, and take out, one file:
-- "<their own id>/cover.jpg". JPEG only, up to 1 MB.
--
-- The rule names the one allowed file outright. It never looks at the
-- storage table from inside that table's own rule, which is what broke
-- uploads in 000400.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 1048576, array['image/jpeg']);

create policy "Singers add their own cover"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'covers'
    and name = (select auth.uid())::text || '/cover.jpg'
  );

create policy "Singers see their own cover file"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'covers'
    and name = (select auth.uid())::text || '/cover.jpg'
  );

create policy "Singers remove their own cover"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'covers'
    and name = (select auth.uid())::text || '/cover.jpg'
  );
