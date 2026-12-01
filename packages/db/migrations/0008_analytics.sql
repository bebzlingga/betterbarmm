-- The estate's own analytics: every page viewed on betterbarmm.com and its
-- workspaces, counted by our own collector (www's /api/hit), not a third party.
-- Run after 0007_school_needs.sql.
--
-- What is kept is what a count needs and nothing that names a person: the page,
-- the workspace, where the reader came from (the site's name, not the link), the
-- country and city as the host reads them from the connection, the kind of
-- device, browser and system, the language, the screen's width and how long the
-- page stayed open. No IP address is stored. A visitor is a key scrambled from
-- the day, the connection and the browser, so it changes every day and cannot be
-- turned back into either. A session is a run of one visitor's views with no gap
-- longer than 30 minutes, across workspaces, found here as each view comes in;
-- nothing is stored in the reader's browser.
--
-- Nobody reads or writes the rows directly: row-level security is on with no
-- policy. Two functions write (a view, then how long it lasted) and one reads,
-- returning counts only, for the public Analytics page.

create table public.page_views (
	id uuid primary key,
	at timestamptz not null default now(),
	workspace text not null,
	path text not null,
	title text not null default '',
	-- The referring site's host, empty when the reader typed the address or it is not known.
	ref_host text not null default '',
	-- When the reader came from one of our own workspaces, which one.
	ref_workspace text not null default '',
	session text not null,
	visitor text not null,
	country text not null default '',
	region text not null default '',
	city text not null default '',
	device text not null default '',
	browser text not null default '',
	os text not null default '',
	lang text not null default '',
	screen integer,
	-- Seconds the page stayed open, filled in when the reader leaves it.
	seconds integer
);

create index page_views_at on public.page_views (at desc);
create index page_views_workspace_at on public.page_views (workspace, at desc);
create index page_views_session on public.page_views (session, at);
create index page_views_visitor on public.page_views (visitor, at desc);

alter table public.page_views enable row level security;

-- A view, as the collector sends it. Every field cut to length; a repeat id is ignored.
create function public.analytics_hit(p jsonb) returns void
language sql security definer set search_path = public as $$
	insert into page_views (id, workspace, path, title, ref_host, ref_workspace, session, visitor, country, region, city, device, browser, os, lang, screen)
	select
		(p->>'id')::uuid,
		left(lower(p->>'workspace'), 40),
		left(p->>'path', 300),
		left(coalesce(p->>'title', ''), 200),
		left(lower(coalesce(p->>'ref_host', '')), 120),
		left(lower(coalesce(p->>'ref_workspace', '')), 40),
		-- The visitor's session if they viewed a page in the last 30 minutes, else a new one.
		coalesce(
			(select pv.session from page_views pv
				where pv.visitor = left(p->>'visitor', 64) and pv.at > now() - interval '30 minutes'
				order by pv.at desc limit 1),
			md5(random()::text || clock_timestamp()::text)
		),
		left(p->>'visitor', 64),
		left(upper(coalesce(p->>'country', '')), 2),
		left(coalesce(p->>'region', ''), 80),
		left(coalesce(p->>'city', ''), 80),
		left(coalesce(p->>'device', ''), 20),
		left(coalesce(p->>'browser', ''), 40),
		left(coalesce(p->>'os', ''), 40),
		left(lower(coalesce(p->>'lang', '')), 12),
		nullif(least(greatest(coalesce((p->>'screen')::int, 0), 0), 10000), 0)
	where p->>'workspace' ~ '^[a-z-]{2,40}$'
		and p->>'path' like '/%'
		and coalesce(p->>'visitor', '') <> ''
	on conflict (id) do nothing;
$$;

-- How long the page stayed open: set once, within a day of the view, at most an hour.
create function public.analytics_leave(p_id uuid, p_seconds integer) returns void
language sql security definer set search_path = public as $$
	update page_views set seconds = least(greatest(p_seconds, 0), 3600)
	where id = p_id and seconds is null and at > now() - interval '1 day';
$$;

-- Everything the Analytics page shows, for the last p_days days, the whole estate or one
-- workspace. Counts only; times in Manila's.
create function public.analytics_report(p_days integer default 30, p_workspace text default null) returns jsonb
language sql stable security definer set search_path = public as $$
	with
	span as (select least(greatest(coalesce(p_days, 30), 1), 3650) as days),
	v as (
		select *, (at at time zone 'Asia/Manila') as local
		from page_views, span
		where at >= now() - make_interval(days => span.days)
			and (p_workspace is null or workspace = p_workspace)
	),
	prev as (
		select * from page_views, span
		where at >= now() - make_interval(days => span.days * 2)
			and at < now() - make_interval(days => span.days)
			and (p_workspace is null or workspace = p_workspace)
	),
	sessions as (
		select session, count(*) as views, min(at) as started,
			count(distinct workspace) as workspaces,
			(array_agg(path order by at))[1] as entry,
			(array_agg(workspace order by at))[1] as entry_workspace,
			(array_agg(path order by at desc))[1] as exit,
			(array_agg(workspace order by at desc))[1] as exit_workspace,
			(array_agg(ref_host order by at))[1] as source
		from v group by session
	)
	select jsonb_build_object(
		'days', (select days from span),
		'since', (select min(at) from page_views),
		'totals', (select jsonb_build_object(
			'views', count(*),
			'visitors', count(distinct visitor),
			'sessions', count(distinct session),
			'seconds', round(avg(seconds)),
			'pages', count(distinct workspace || path)
		) from v),
		'previous', (select jsonb_build_object(
			'views', count(*), 'visitors', count(distinct visitor), 'sessions', count(distinct session)
		) from prev),
		'sessionStats', (select jsonb_build_object(
			'bounced', count(*) filter (where views = 1),
			'multiWorkspace', count(*) filter (where workspaces > 1),
			'perSession', round(avg(views), 2)
		) from sessions),
		'now', (select jsonb_build_object(
			'sessions', count(distinct session) filter (where at > now() - interval '5 minutes'),
			'views', count(*) filter (where at > now() - interval '30 minutes')
		) from page_views where at > now() - interval '30 minutes' and (p_workspace is null or workspace = p_workspace)),
		'daily', (select coalesce(jsonb_agg(d order by d.day), '[]') from (
			select local::date as day, count(*) as views, count(distinct visitor) as visitors
			from v group by 1
		) d),
		'workspaces', (select coalesce(jsonb_agg(w order by w.views desc), '[]') from (
			select workspace, count(*) as views, count(distinct visitor) as visitors,
				count(distinct session) as sessions, round(avg(seconds)) as seconds, count(distinct path) as pages
			from v group by workspace
		) w),
		'pages', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select workspace, path, max(title) as title, count(*) as views,
				count(distinct visitor) as visitors, round(avg(seconds)) as seconds
			from v group by workspace, path order by views desc limit 60
		) x),
		'entries', (select coalesce(jsonb_agg(x order by x.sessions desc), '[]') from (
			select entry_workspace as workspace, entry as path, count(*) as sessions,
				count(*) filter (where views = 1) as bounced
			from sessions group by 1, 2 order by sessions desc limit 15
		) x),
		'exits', (select coalesce(jsonb_agg(x order by x.sessions desc), '[]') from (
			select exit_workspace as workspace, exit as path, count(*) as sessions
			from sessions group by 1, 2 order by sessions desc limit 15
		) x),
		'sources', (select coalesce(jsonb_agg(x order by x.sessions desc), '[]') from (
			select source as host, count(*) as sessions from sessions group by 1 order by sessions desc limit 20
		) x),
		'moves', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select ref_workspace as "from", workspace as "to", count(*) as views
			from v where ref_workspace <> '' and ref_workspace <> workspace
			group by 1, 2 order by views desc limit 20
		) x),
		'countries', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select country, count(*) as views, count(distinct visitor) as visitors
			from v group by 1 order by views desc limit 30
		) x),
		'cities', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select city, region, country, count(*) as views, count(distinct visitor) as visitors
			from v where city <> '' group by 1, 2, 3 order by views desc limit 30
		) x),
		'devices', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select device as name, count(*) as views, count(distinct visitor) as visitors from v group by 1
		) x),
		'browsers', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select browser as name, count(*) as views, count(distinct visitor) as visitors from v group by 1 limit 12
		) x),
		'systems', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select os as name, count(*) as views, count(distinct visitor) as visitors from v group by 1 limit 12
		) x),
		'languages', (select coalesce(jsonb_agg(x order by x.views desc), '[]') from (
			select split_part(lang, '-', 1) as name, count(*) as views, count(distinct visitor) as visitors
			from v group by 1 order by views desc limit 12
		) x),
		'screens', (select coalesce(jsonb_agg(x order by x.min), '[]') from (
			select case when screen < 640 then 0 when screen < 1024 then 640 when screen < 1440 then 1024 else 1440 end as min,
				count(*) as views
			from v where screen is not null group by 1
		) x),
		'hours', (select coalesce(jsonb_agg(x order by x.hour), '[]') from (
			select extract(hour from local)::int as hour, count(*) as views from v group by 1
		) x),
		'weekdays', (select coalesce(jsonb_agg(x order by x.day), '[]') from (
			select extract(isodow from local)::int as day, count(*) as views from v group by 1
		) x)
	);
$$;

revoke all on function public.analytics_hit(jsonb) from public;
revoke all on function public.analytics_leave(uuid, integer) from public;
revoke all on function public.analytics_report(integer, text) from public;
grant execute on function public.analytics_hit(jsonb) to anon, authenticated;
grant execute on function public.analytics_leave(uuid, integer) to anon, authenticated;
grant execute on function public.analytics_report(integer, text) to anon, authenticated;
