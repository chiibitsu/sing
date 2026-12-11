-- The signing. Its tests (tests/db) were written before this file.
--
-- One action, all or nothing:
--   the signer pays the singer's current price,
--   on a first signing the whole fee goes to the singer,
--   otherwise the outbid holder gets back what they paid plus half the
--   rise (rounded down) and the singer gets the rest, odd coin included,
--   the singer's value rises 25%, rounded up,
--   and every coin move is written to the ledger.
-- Whole numbers only (bigint). The browser sends the price it saw; if
-- that is not the real price, nobody is charged and the answer says the
-- real price.
create function public.sign_singer(p_singer uuid, p_seen_price bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Who is asking comes from their session, never from the browser.
  v_uid uuid := (select auth.uid());
  v_singer public.profiles%rowtype;
  v_signer public.profiles%rowtype;
  v_price bigint;
  v_refund bigint := 0;      -- what the outbid holder paid, given back
  v_rise_share bigint := 0;  -- half the rise, rounded down, to the outbid holder
  v_to_singer bigint;
  v_new_value bigint;
  v_now timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  if p_singer is null then
    return jsonb_build_object('ok', false, 'code', 'no_singer');
  end if;
  if p_singer = v_uid then
    return jsonb_build_object('ok', false, 'code', 'self');
  end if;

  -- One signing at a time, across the whole app. Two people signing at
  -- the same moment queue up here; the second one then sees the new
  -- price and is refused. The lock ends when this call ends.
  perform pg_advisory_xact_lock(615);
  v_now := clock_timestamp();

  select * into v_singer from public.profiles where id = p_singer for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_singer');
  end if;
  select * into v_signer from public.profiles where id = v_uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;

  if v_singer.held_by = v_uid then
    return jsonb_build_object(
      'ok', false, 'code', 'already_yours', 'singer_name', v_singer.stage_name
    );
  end if;

  -- The server's price is the only price. A missing, made-up or stale
  -- price from the browser charges nobody.
  v_price := v_singer.value;
  if p_seen_price is distinct from v_price then
    return jsonb_build_object(
      'ok', false,
      'code', case when v_singer.held_by is null then 'price_changed' else 'beaten' end,
      'price', v_price
    );
  end if;

  if v_signer.last_signed_at is not null
     and v_now - v_signer.last_signed_at < interval '5 seconds' then
    return jsonb_build_object('ok', false, 'code', 'too_fast');
  end if;

  if v_signer.coins < v_price then
    return jsonb_build_object(
      'ok', false, 'code', 'short', 'need', v_price - v_signer.coins
    );
  end if;

  -- Who gets what. With no holder to pay back (a first signing, or the
  -- holder has left), the whole fee goes to the singer.
  if v_singer.held_by is not null and v_singer.last_paid is not null then
    v_refund := least(v_singer.last_paid, v_price);
    v_rise_share := (v_price - v_refund) / 2;
  end if;
  v_to_singer := v_price - v_refund - v_rise_share;

  -- 25% up, rounded up, in whole numbers.
  v_new_value := (v_price * 125 + 99) / 100;

  update public.profiles
  set coins = coins - v_price, last_signed_at = v_now
  where id = v_uid;

  if v_refund > 0 then
    update public.profiles
    set coins = coins + v_refund + v_rise_share
    where id = v_singer.held_by;

    insert into public.ledger (kind, from_id, to_id, singer_id, amount)
    values ('refund', v_uid, v_singer.held_by, p_singer, v_refund);
    if v_rise_share > 0 then
      insert into public.ledger (kind, from_id, to_id, singer_id, amount)
      values ('rise_share', v_uid, v_singer.held_by, p_singer, v_rise_share);
    end if;
  end if;

  update public.profiles
  set coins = coins + v_to_singer,
      value = v_new_value,
      held_by = v_uid,
      last_paid = v_price,
      discovered_by = coalesce(discovered_by, v_uid)
  where id = p_singer;

  if v_to_singer > 0 then
    insert into public.ledger (kind, from_id, to_id, singer_id, amount)
    values ('signing_fee', v_uid, p_singer, p_singer, v_to_singer);
  end if;

  return jsonb_build_object(
    'ok', true,
    'paid', v_price,
    'new_value', v_new_value,
    'first', v_singer.discovered_by is null,
    'singer_name', v_singer.stage_name
  );
end;
$$;

-- Only signed-in users may call it. Logged-out visitors cannot.
revoke all on function public.sign_singer(uuid, bigint) from public, anon;
grant execute on function public.sign_singer(uuid, bigint) to authenticated;
