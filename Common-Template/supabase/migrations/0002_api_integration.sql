-- Align practice drafts with the app's per-question, per-break draft scope.
alter table public.practice_drafts
  drop constraint if exists practice_drafts_user_id_question_id_key;

alter table public.practice_drafts
  add constraint practice_drafts_user_question_break_key
  unique (user_id, question_id, career_break_id);

-- Prevent users from attaching rows to another user's career breaks even when
-- they write directly through Supabase instead of using the FastAPI endpoints.
create or replace function public.assert_owned_explanation_breaks()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  referenced_break_id uuid;
begin
  foreach referenced_break_id in array new.career_break_ids loop
    if not exists (
      select 1
      from public.career_breaks
      where id = referenced_break_id
        and user_id = new.user_id
    ) then
      raise exception 'Career-break reference is not owned by this user.'
        using errcode = '23503';
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists trg_saved_explanations_owned_breaks
  on public.saved_explanations;
create trigger trg_saved_explanations_owned_breaks
  before insert or update on public.saved_explanations
  for each row execute function public.assert_owned_explanation_breaks();

create or replace function public.assert_owned_practice_break()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.career_break_id is not null and not exists (
    select 1
    from public.career_breaks
    where id = new.career_break_id
      and user_id = new.user_id
  ) then
    raise exception 'Career-break reference is not owned by this user.'
      using errcode = '23503';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_practice_drafts_owned_break
  on public.practice_drafts;
create trigger trg_practice_drafts_owned_break
  before insert or update on public.practice_drafts
  for each row execute function public.assert_owned_practice_break();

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
    and p_break_id = any(career_break_ids)
    and cardinality(array_remove(career_break_ids, p_break_id)) = 0;

  update public.saved_explanations
  set career_break_ids = array_remove(career_break_ids, p_break_id)
  where user_id = auth.uid()
    and p_break_id = any(career_break_ids)
    and cardinality(array_remove(career_break_ids, p_break_id)) > 0;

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
