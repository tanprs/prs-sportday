-- ============================================================
-- 0013: sport_captain/house_captain can edit team_members after
-- submit (not just while status = 'draft' + registration window
-- open)
--
-- Before this migration, sport_captain/house_captain lost all
-- write access to team_members the moment a team left 'draft'
-- status — which, combined with the auto-approve trigger in
-- 0011 (teams jump straight to 'approved' once the roster hits
-- team_size on submit), meant captains had essentially no way to
-- fix a mistake (wrong student, needed substitute) after
-- submitting. Tan asked for captains to be able to add/edit an
-- already-submitted roster.
--
-- Fix: relax the sport_captain/house_captain condition on
-- teams_update + members_insert/update/delete from
--   status = 'draft' and registration_is_open(house_color)
-- to
--   status <> 'locked'
-- — i.e. same cutoff house_teacher already gets on team_members.
-- 'locked' remains the one status where the roster is frozen for
-- everyone except admin/teacher, since that's the explicit
-- "final roster, stop touching it" signal staff use before
-- matches begin. Registration-window closing no longer blocks
-- editing an existing team (it still blocks *creating new* teams
-- — teams_insert is untouched here).
-- ============================================================

drop policy if exists "teams_update" on teams;
create policy "teams_update" on teams
  for update to authenticated
  using (
    auth_role() in ('admin','teacher')
    or (auth_role() = 'house_teacher' and house_color = auth_house_color())
    or (auth_role() in ('sport_captain','house_captain') and house_color = auth_house_color()
        and status <> 'locked')
  )
  with check (
    auth_role() in ('admin','teacher')
    or (auth_role() = 'house_teacher' and house_color = auth_house_color())
    or (auth_role() in ('sport_captain','house_captain') and house_color = auth_house_color())
  );

drop policy if exists "members_insert" on team_members;
create policy "members_insert" on team_members
  for insert to authenticated
  with check (
    auth_role() in ('admin','teacher')
    or (
      auth_role() = 'house_teacher'
      and (select house_color from teams where id = team_id) = auth_house_color()
      and (select status from teams where id = team_id) <> 'locked'
    )
    or (
      auth_role() in ('sport_captain','house_captain')
      and (select house_color from teams where id = team_id) = auth_house_color()
      and (select status from teams where id = team_id) <> 'locked'
    )
  );

drop policy if exists "members_update" on team_members;
create policy "members_update" on team_members
  for update to authenticated
  using (
    auth_role() in ('admin','teacher')
    or (
      auth_role() = 'house_teacher'
      and (select house_color from teams where id = team_id) = auth_house_color()
      and (select status from teams where id = team_id) <> 'locked'
    )
    or (
      auth_role() in ('sport_captain','house_captain')
      and (select house_color from teams where id = team_id) = auth_house_color()
      and (select status from teams where id = team_id) <> 'locked'
    )
  )
  with check (
    auth_role() in ('admin','teacher')
    or (auth_role() = 'house_teacher' and (select house_color from teams where id = team_id) = auth_house_color())
    or (auth_role() in ('sport_captain','house_captain') and (select house_color from teams where id = team_id) = auth_house_color())
  );

drop policy if exists "members_delete" on team_members;
create policy "members_delete" on team_members
  for delete to authenticated
  using (
    auth_role() in ('admin','teacher')
    or (
      auth_role() = 'house_teacher'
      and (select house_color from teams where id = team_id) = auth_house_color()
      and (select status from teams where id = team_id) <> 'locked'
    )
    or (
      auth_role() in ('sport_captain','house_captain')
      and (select house_color from teams where id = team_id) = auth_house_color()
      and (select status from teams where id = team_id) <> 'locked'
    )
  );
