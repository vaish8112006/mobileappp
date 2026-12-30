-- Align practice drafts with the app's per-question, per-break draft scope.
alter table public.practice_drafts
  drop constraint if exists practice_drafts_user_id_question_id_key;

alter table public.practice_drafts
  add constraint practice_drafts_user_question_break_key
  unique (user_id, question_id, career_break_id);

-- Delete an owned break and keep saved explanations consistent in one transaction.
create or replace function public.delete_own_career_break(p_break_id uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  deleted_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.saved_explanations
  where user_id = auth.uid()
    and career_break_ids = array[p_break_id];

  update public.saved_explanations
  set career_break_ids = array_remove(career_break_ids, p_break_id)
  where user_id = auth.uid()
    and p_break_id = any(career_break_ids);

  delete from public.career_breaks
  where id = p_break_id and user_id = auth.uid()
  returning id into deleted_id;

  if deleted_id is null then
    raise exception 'Career break not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.delete_own_career_break(uuid) from public;
grant execute on function public.delete_own_career_break(uuid) to authenticated;
