-- Public grievances: what people in the region say is wrong and want fixed, a
-- road, a missing teacher, a clinic with no doctor, an office that never
-- answers. Run after 0008_analytics.sql.
--
-- Anyone may file one (the Grievances workspace posts with the anon key). It
-- waits for an editor, who approves it for the board or declines it (user
-- decision: an editor approves first, so names of private people, accusations
-- and phone numbers never reach the site unread).
--
-- BetterBARMM resolves nothing (user decision): it collects what people say, sums
-- it up, and forwards it to the office responsible. So those are the statuses:
-- open (collecting), summarized, forwarded, or closed with a reason. Each move is
-- an entry in its timeline, and the summary is the body of the move to summarized.
--
-- Readers upvote anonymously, one vote a browser (user decision): the workspace
-- keeps a random key in an httpOnly cookie and sends only its hash here. Votes
-- and comments go through functions; nobody reads the vote rows.
--
-- Comments wait for an editor too, for the same reason posts do. An editor's or
-- an office's reply is an entry in the timeline, marked official.

create table public.grievances (
	id uuid primary key default gen_random_uuid(),
	-- The short number people quote: "grievance #128".
	ref integer generated always as identity unique,
	title text not null check (char_length(title) between 8 and 140),
	details text not null check (char_length(details) between 30 and 4000),
	-- What the poster says they have (user decision: the form reads "Hi, I have a …").
	kind text not null default 'concern' check (kind in ('complaint', 'concern', 'request', 'report', 'rant')),
	category text not null check (category in ('roads', 'water', 'power', 'health', 'education', 'social', 'peace', 'environment', 'transport', 'services', 'pay', 'workplace', 'conduct', 'corruption', 'other')),
	-- The office the poster thinks is responsible: its slug in the directory, and its name as posted.
	office text check (office is null or char_length(office) <= 80),
	office_name text check (office_name is null or char_length(office_name) <= 160),
	-- Where: the province or city's slug, and the municipality's, with its name.
	area text check (area is null or char_length(area) <= 60),
	town text check (town is null or char_length(town) <= 60),
	town_name text check (town_name is null or char_length(town_name) <= 100),
	poster text not null check (poster in ('resident', 'employee', 'contract', 'worker', 'student', 'business', 'official', 'other')),
	-- The name shown with it, if the poster gives one. Empty is "Anonymous".
	public_name text not null default '' check (char_length(public_name) <= 60),
	-- Private: how to reach the poster. Never shown on the site.
	contact text check (contact is null or char_length(contact) <= 200),
	status text not null default 'new' check (status in ('new', 'declined', 'open', 'summarized', 'forwarded', 'closed')),
	-- Closed as a repeat of another grievance: that one.
	duplicate_of uuid references public.grievances (id) on delete set null,
	-- Kept by the functions below; read by everyone.
	votes integer not null default 0,
	-- How many different municipalities and cities its "me too"s name, where they name one.
	places integer not null default 0,
	comments integer not null default 0,
	reviewed_by uuid references auth.users (id) on delete set null,
	reviewed_by_email text not null default '',
	reviewed_at timestamptz,
	-- The last time it was sent to the office.
	forwarded_at timestamptz,
	-- The last time anything happened to it: a move, a reply, a comment.
	updated_at timestamptz not null default now(),
	created_at timestamptz not null default now()
);

create index grievances_status on public.grievances (status, created_at desc);
create index grievances_votes on public.grievances (votes desc) where status in ('open', 'summarized', 'forwarded');
create index grievances_office on public.grievances (office);
create index grievances_area on public.grievances (area, town);

alter table public.grievances enable row level security;

-- Anyone may file a new grievance, and only a new one.
create policy "grievances: anyone files" on public.grievances
	for insert with check (status = 'new' and reviewed_by is null and votes = 0 and places = 0 and comments = 0 and duplicate_of is null and forwarded_at is null);

-- The public reads what an editor has let through; editors read everything.
create policy "grievances: public reads the board" on public.grievances
	for select using (status not in ('new', 'declined') or public.is_editor());

create policy "grievances: editors move" on public.grievances
	for update using (public.is_editor()) with check (public.is_editor());

-- Column by column, so the contact detail cannot be read with the anon key.
revoke all on public.grievances from anon;
-- `id` too: the workspace makes it, so it can file the grievance's photos under it in the same request.
grant insert (id, kind, title, details, category, office, office_name, area, town, town_name, poster, public_name, contact) on public.grievances to anon;
grant select (id, ref, kind, title, details, category, office, office_name, area, town, town_name, poster, public_name, status, duplicate_of, votes, places, comments, reviewed_at, forwarded_at, updated_at, created_at) on public.grievances to anon;

-- ---------------------------------------------------------------------------
-- The timeline: every move, and every official reply.
-- ---------------------------------------------------------------------------

create table public.grievance_events (
	id uuid primary key default gen_random_uuid(),
	grievance_id uuid not null references public.grievances (id) on delete cascade,
	kind text not null check (kind in ('status', 'reply')),
	-- For a move, the status it moved to.
	status text check (status is null or status in ('open', 'summarized', 'forwarded', 'closed')),
	body text not null default '' check (char_length(body) <= 4000),
	-- Who is speaking: "BetterBARMM editors", or the office that answered.
	author_name text not null default 'BetterBARMM editors' check (char_length(author_name) <= 160),
	-- An office's own answer, as against an editor's note.
	official boolean not null default false,
	created_by uuid references auth.users (id) on delete set null,
	created_at timestamptz not null default now()
);

create index grievance_events_grievance on public.grievance_events (grievance_id, created_at);

alter table public.grievance_events enable row level security;

create policy "grievance_events: public reads the board's" on public.grievance_events
	for select using (exists (select 1 from public.grievances g where g.id = grievance_id and g.status not in ('new', 'declined')) or public.is_editor());

create policy "grievance_events: editors write" on public.grievance_events
	for all using (public.is_editor()) with check (public.is_editor());

-- A move or a reply is activity.
create function public.grievance_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
	update grievances set updated_at = now() where id = new.grievance_id;
	return new;
end $$;

create trigger grievance_events_touch after insert on public.grievance_events
	for each row execute function public.grievance_touch();

-- ---------------------------------------------------------------------------
-- Comments: anyone posts, an editor lets each through.
-- ---------------------------------------------------------------------------

create table public.grievance_comments (
	id uuid primary key default gen_random_uuid(),
	grievance_id uuid not null references public.grievances (id) on delete cascade,
	body text not null check (char_length(body) between 2 and 2000),
	public_name text not null default '' check (char_length(public_name) <= 60),
	status text not null default 'new' check (status in ('new', 'approved', 'hidden')),
	created_at timestamptz not null default now()
);

create index grievance_comments_grievance on public.grievance_comments (grievance_id, created_at);
create index grievance_comments_status on public.grievance_comments (status, created_at desc);

alter table public.grievance_comments enable row level security;

create policy "grievance_comments: anyone posts" on public.grievance_comments
	for insert with check (status = 'new' and exists (select 1 from public.grievances g where g.id = grievance_id and g.status not in ('new', 'declined')));

create policy "grievance_comments: public reads approved" on public.grievance_comments
	for select using (status = 'approved' or public.is_editor());

create policy "grievance_comments: editors review" on public.grievance_comments
	for update using (public.is_editor()) with check (public.is_editor());

revoke all on public.grievance_comments from anon;
grant insert (grievance_id, body, public_name) on public.grievance_comments to anon;
grant select (id, grievance_id, body, public_name, status, created_at) on public.grievance_comments to anon;

-- The count on the grievance follows the approved comments.
create function public.grievance_comment_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
	update grievances g set
		comments = (select count(*) from grievance_comments c where c.grievance_id = g.id and c.status = 'approved'),
		updated_at = case when new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then now() else g.updated_at end
	where g.id = new.grievance_id;
	return new;
end $$;

create trigger grievance_comments_count after insert or update of status on public.grievance_comments
	for each row execute function public.grievance_comment_count();

-- ---------------------------------------------------------------------------
-- Votes: one a browser, through a function. Nobody reads the rows.
-- ---------------------------------------------------------------------------

create table public.grievance_votes (
	grievance_id uuid not null references public.grievances (id) on delete cascade,
	-- The hash of the browser's key, never the key.
	voter text not null check (char_length(voter) between 32 and 128),
	-- Where the voter says they are, if they say (user decision: optional): the province's slug and the municipality's.
	area text check (area ~ '^[a-z0-9-]{1,60}$'),
	town text check (town ~ '^[a-z0-9-]{1,60}$'),
	at timestamptz not null default now(),
	primary key (grievance_id, voter)
);

create index grievance_votes_voter on public.grievance_votes (voter);
create index grievance_votes_recent on public.grievance_votes (grievance_id, at desc);

alter table public.grievance_votes enable row level security;

-- A grievance's two counts, from its votes. The caller holds its row.
create function public.grievance_recount(p_id uuid) returns void
language sql security definer set search_path = public as $$
	update grievances g set (votes, places) = (select count(*), count(distinct v.area || '/' || v.town) from grievance_votes v where v.grievance_id = p_id) where g.id = p_id;
$$;

-- Say "me too" (p_on), or take it back. Saying which, rather than flipping whatever is there, means a second tab or a
-- retried request cannot undo a vote. A place can come with it, or later from the same browser. Only a grievance that is
-- still collecting (not closed) takes votes.
-- ponytail: the anon key can call this with made-up voter keys, so a script could stuff the count. The cap of 60 new
-- votes a minute on one grievance only slows that (it still lets 86,400 a day through); a voter token signed by the
-- workspace and checked here is the upgrade if it happens.
create function public.grievance_vote(p_id uuid, p_voter text, p_on boolean, p_area text default null, p_town text default null)
returns table (votes integer, voted boolean)
language plpgsql security definer set search_path = public as $$
begin
	if p_voter is null or char_length(p_voter) not between 32 and 128 then raise exception 'bad voter'; end if;
	-- Votes on one grievance take turns: two at once would each count without the other.
	perform 1 from grievances g where g.id = p_id and g.status in ('open', 'summarized', 'forwarded') for update;
	if not found then raise exception 'not open for votes'; end if;
	if not p_on then
		delete from grievance_votes v where v.grievance_id = p_id and v.voter = p_voter;
	else
		if not exists (select 1 from grievance_votes v where v.grievance_id = p_id and v.voter = p_voter) then
			if (select count(*) from grievance_votes v where v.grievance_id = p_id and v.at > now() - interval '1 minute') >= 60 then
				raise exception 'too many votes, try again in a minute';
			end if;
			insert into grievance_votes (grievance_id, voter) values (p_id, p_voter);
		end if;
		if p_area is not null and p_town is not null then
			update grievance_votes v set area = p_area, town = p_town where v.grievance_id = p_id and v.voter = p_voter;
		end if;
	end if;
	perform grievance_recount(p_id);
	return query select g.votes, p_on from grievances g where g.id = p_id;
end $$;

-- Closed as a repeat: its "me too"s join the original's, a browser that said it on both counted once.
-- ponytail: pointing it at another original later adds them there but does not take them off the first.
create function public.grievance_merge_votes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
	perform 1 from grievances g where g.id = new.duplicate_of for update;
	insert into grievance_votes as o (grievance_id, voter, area, town, at)
		select new.duplicate_of, v.voter, v.area, v.town, v.at from grievance_votes v where v.grievance_id = new.id
		on conflict (grievance_id, voter) do update set area = excluded.area, town = excluded.town where o.town is null;
	perform grievance_recount(new.duplicate_of);
	return new;
end $$;

create trigger grievances_merge_votes after update of duplicate_of on public.grievances
	for each row when (new.duplicate_of is not null and new.duplicate_of is distinct from old.duplicate_of)
	execute function public.grievance_merge_votes();

-- Where the "me too"s are from, for an editor's summary. A municipality is named only once 3 people chose it; fewer are
-- given as their province alone, so one person cannot be picked out by their town.
create function public.grievance_vote_places()
returns table (grievance_id uuid, area text, town text, people integer)
language sql stable security definer set search_path = public as $$
	select t.grievance_id, t.area, case when t.n >= 3 then t.town end, sum(t.n)::integer
	from (select v.grievance_id, v.area, v.town, count(*) n from grievance_votes v where v.town is not null group by 1, 2, 3) t
	where public.is_editor()
	group by 1, 2, 3
	order by 4 desc;
$$;

-- Which of these grievances this browser has voted for.
create function public.grievance_my_votes(p_voter text)
returns setof uuid
language sql stable security definer set search_path = public as $$
	select grievance_id from grievance_votes where voter = p_voter;
$$;

revoke all on function public.grievance_recount(uuid) from public, anon, authenticated;
revoke all on function public.grievance_vote_places() from public, anon;
grant execute on function public.grievance_vote_places() to authenticated;
revoke all on function public.grievance_vote(uuid, text, boolean, text, text) from public;
revoke all on function public.grievance_my_votes(text) from public;
grant execute on function public.grievance_vote(uuid, text, boolean, text, text) to anon, authenticated;
grant execute on function public.grievance_my_votes(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Photos (user decision: "allow sending of photo"): up to 3 a grievance, in a
-- private bucket, each under its grievance's id. The workspace redraws every
-- photo in the browser before sending it, which drops the location and camera
-- data a phone writes into the file. Like the grievance, a photo shows only once
-- an editor has put the grievance on the board; an editor can remove one first.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('grievance-photos', 'grievance-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- A grievance still waiting for review, seen past row-level security: the anon key cannot see new rows itself.
create function public.grievance_is_new(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
	select exists (select 1 from grievances where id::text = p_id and status = 'new' and created_at > now() - interval '1 hour');
$$;

-- The folder a photo is under is its grievance's id.
create function public.grievance_is_public(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
	select exists (select 1 from grievances where id::text = p_id and status not in ('new', 'declined'));
$$;

-- How many photos a grievance has, counted past row-level security (the anon key cannot see a waiting grievance's photos).
create function public.grievance_photo_count(p_id text) returns bigint
language sql stable security definer set search_path = public, storage as $$
	select count(*) from storage.objects o where o.bucket_id = 'grievance-photos' and (storage.foldername(o.name))[1] = p_id;
$$;

grant execute on function public.grievance_is_new(text) to anon, authenticated;
grant execute on function public.grievance_photo_count(text) to anon, authenticated;
grant execute on function public.grievance_is_public(text) to anon, authenticated;

-- Anyone may add a photo to a grievance filed in the last hour and still waiting, and no more than 3.
create policy "grievance photos: filed with a new grievance" on storage.objects
	for insert to anon, authenticated with check (
		bucket_id = 'grievance-photos'
		and public.grievance_is_new((storage.foldername(name))[1])
		and public.grievance_photo_count((storage.foldername(name))[1]) < 3
	);

-- The public sees a photo once its grievance is on the board; editors see them all.
create policy "grievance photos: public once on the board" on storage.objects
	for select using (bucket_id = 'grievance-photos' and (public.grievance_is_public((storage.foldername(name))[1]) or public.is_editor()));

create policy "grievance photos: editors remove" on storage.objects
	for delete using (bucket_id = 'grievance-photos' and public.is_editor());
