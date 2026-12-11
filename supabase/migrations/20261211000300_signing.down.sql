-- Undo: take the signing function back out.
drop function if exists public.sign_singer(uuid, bigint);
