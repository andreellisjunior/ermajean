-- Retain meal ownership policies and existing single-slot upserts.
alter table public.meal_plans add column if not exists batch jsonb;

create or replace function public.check_meal_batch() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op='UPDATE' and (new.recipe_id is distinct from old.recipe_id
      or new.date is distinct from old.date or new.meal_type is distinct from old.meal_type) then
    new.batch := null;
  end if;
  if new.batch is null then return new; end if;
  if jsonb_typeof(new.batch) <> 'object'
     or not (new.batch ?& array['portions','packed','actual','lunch'])
     or new.batch - array['portions','packed','actual','lunch'] <> '{}'::jsonb
     or jsonb_typeof(new.batch->'portions') <> 'number'
     or jsonb_typeof(new.batch->'packed') <> 'number'
     or (new.batch->>'portions') !~ '^([1-9][0-9]?|100)$'
     or (new.batch->>'packed') !~ '^([1-9][0-9]?|100)$'
     or jsonb_typeof(new.batch->'actual') not in ('null','number')
     or coalesce(new.batch->>'actual','0') !~ '^([0-9]|[1-9][0-9]|1[0-9]{2}|200)$'
     or jsonb_typeof(new.batch->'lunch') <> 'string'
     or (new.batch->>'lunch') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or (new.batch->>'lunch')::date <= new.date then
    raise exception 'Invalid meal portions or lunch date' using errcode='23514';
  end if;
  return new;
end;
$$;
drop trigger if exists validate_meal_batch on public.meal_plans;
create trigger validate_meal_batch before insert or update on public.meal_plans
for each row execute function public.check_meal_batch();
