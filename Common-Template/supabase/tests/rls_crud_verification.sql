-- Replace both UUIDs with existing auth.users IDs in a non-production project.
-- Run in the Supabase SQL Editor. All changes are rolled back at the end.
begin;
set local role authenticated;

do $$
declare
  user_a uuid := 'REPLACE_WITH_USER_A_UUID';
  user_b uuid := 'REPLACE_WITH_USER_B_UUID';
  break_id uuid;
  explanation_id uuid;
  affected_rows integer;
begin
  if user_a = user_b then
    raise exception 'Use two different test users.';
  end if;

  perform set_config('request.jwt.claim.sub', user_a::text, true);

  insert into public.profiles (id, full_name)
  values (auth.uid(), 'RLS test profile')
  on conflict (id) do update set full_name = excluded.full_name;

  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'User A could not read their profile.';
  end if;

  update public.profiles
  set target_role = 'RLS test role'
  where id = auth.uid();
  if not found then
    raise exception 'User A could not update their profile.';
  end if;

  insert into public.career_breaks (
    user_id, title, start_date, end_date, is_ongoing
  )
  values (auth.uid(), 'RLS test break', date '2024-01-01', date '2024-02-01', false)
  returning id into break_id;

  if not exists (
    select 1 from public.career_breaks where id = break_id
  ) then
    raise exception 'User A could not read their career break.';
  end if;

  update public.career_breaks
  set title = 'Updated RLS test break'
  where id = break_id;
  if not found then
    raise exception 'User A could not update their career break.';
  end if;

  insert into public.saved_explanations (
    user_id, career_break_ids, format, length, tone, full_text
  )
  values (
    auth.uid(), array[break_id], 'resume_gap', 'concise', 'professional',
    'RLS test explanation'
  )
  returning id into explanation_id;

  if not exists (
    select 1 from public.saved_explanations where id = explanation_id
  ) then
    raise exception 'User A could not read their saved explanation.';
  end if;

  update public.saved_explanations
  set full_text = 'Updated RLS test explanation'
  where id = explanation_id;
  if not found then
    raise exception 'User A could not update their saved explanation.';
  end if;

  perform set_config('request.jwt.claim.sub', user_b::text, true);

  if exists (select 1 from public.profiles where id = user_a)
     or exists (select 1 from public.career_breaks where id = break_id)
     or exists (select 1 from public.saved_explanations where id = explanation_id) then
    raise exception 'User B can read User A data.';
  end if;

  update public.profiles set full_name = 'Unauthorized' where id = user_a;
  get diagnostics affected_rows = ROW_COUNT;
  if affected_rows <> 0 then
    raise exception 'User B updated User A profile data.';
  end if;

  update public.career_breaks set title = 'Unauthorized' where id = break_id;
  get diagnostics affected_rows = ROW_COUNT;
  if affected_rows <> 0 then
    raise exception 'User B updated User A career-break data.';
  end if;

  update public.saved_explanations
  set full_text = 'Unauthorized'
  where id = explanation_id;
  get diagnostics affected_rows = ROW_COUNT;
  if affected_rows <> 0 then
    raise exception 'User B updated User A saved-explanation data.';
  end if;

  delete from public.profiles where id = user_a;
  get diagnostics affected_rows = ROW_COUNT;
  if affected_rows <> 0 then
    raise exception 'User B deleted User A profile data.';
  end if;

  begin
    insert into public.career_breaks (
      user_id, title, start_date, end_date, is_ongoing
    )
    values (user_a, 'Unauthorized insert', date '2024-01-01', date '2024-02-01', false);
    raise exception 'User B inserted a career break for User A.';
  exception
    when insufficient_privilege then null;
  end;

  begin
    insert into public.saved_explanations (
      user_id, career_break_ids, format, length, tone, full_text
    )
    values (
      user_a, array[break_id], 'resume_gap', 'concise', 'professional',
      'Unauthorized insert'
    );
    raise exception 'User B inserted an explanation for User A.';
  exception
    when insufficient_privilege or foreign_key_violation then null;
  end;

  delete from public.career_breaks where id = break_id;
  get diagnostics affected_rows = ROW_COUNT;
  if affected_rows <> 0 then
    raise exception 'User B deleted User A career-break data.';
  end if;

  delete from public.saved_explanations where id = explanation_id;
  get diagnostics affected_rows = ROW_COUNT;
  if affected_rows <> 0 then
    raise exception 'User B deleted User A explanation data.';
  end if;

  begin
    insert into public.saved_explanations (
      user_id, career_break_ids, format, length, tone, full_text
    )
    values (
      auth.uid(), array[break_id], 'resume_gap', 'concise', 'professional',
      'Cross-user reference must be rejected'
    );
    raise exception 'User B attached an explanation to User A career-break data.';
  exception
    when foreign_key_violation then null;
  end;

  begin
    insert into public.practice_drafts (
      user_id, question_id, career_break_id, draft_answer
    )
    values (auth.uid(), 'rls_test', break_id, 'Cross-user reference must be rejected');
    raise exception 'User B attached a practice draft to User A career-break data.';
  exception
    when foreign_key_violation then null;
  end;

  perform set_config('request.jwt.claim.sub', user_a::text, true);
  delete from public.saved_explanations where id = explanation_id;
  if not found then
    raise exception 'User A could not delete their saved explanation.';
  end if;

  delete from public.career_breaks where id = break_id;
  if not found then
    raise exception 'User A could not delete their career break.';
  end if;

  delete from public.profiles where id = auth.uid();
  if not found then
    raise exception 'User A could not delete their profile.';
  end if;
end;
$$;

rollback;
