-- The first migration drafted the signing function as part of the database
-- design. The plan says the signing tests come first and must be seen to
-- fail before the signing code exists. So the function is taken back out
-- here, and returns in the signing lane after its tests are committed red.
drop function if exists public.sign_singer(uuid, bigint);
