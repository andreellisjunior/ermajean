-- Apply after the ownership migrations on a new project only.
-- Never copy permissions or billing fields from signup metadata.
create function public.ej_new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.ej_new_profile() from public, anon, authenticated;
create trigger ej_profile_after_signup after insert on auth.users
for each row execute function public.ej_new_profile();
