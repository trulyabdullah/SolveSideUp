-- Personal ratings never affect the catalog or derived scoring.
grant update (personal_difficulty, confidence) on public.library_entries to authenticated;
create policy "Edit my own ratings" on public.library_entries for update to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));
