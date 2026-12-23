import { csvResponse } from '@betterbarmm/editorial/csv'
import type { NextRequest } from 'next/server'
import { CATEGORIES, ebarmmHref, fundLabel, matchMpw, mpwQuery } from '../../../_lib/mpw'

/* The projects the explorer is showing, every page, as a CSV. */
export function GET(request: NextRequest) {
	return csvResponse(
		'barmm-mpw-projects',
		['project code', 'project', 'fund year', 'fund', 'category', 'kind', 'cost (PHP)', 'cost note', 'status', 'contractor', 'length', 'location as written', 'municipality', 'province or area', 'district office', 'mapped', 'UTM 51N x', 'UTM 51N y', 'Act year', 'Act project', 'Act amount (PHP)', 'Act PDF page', 'likely bid notice', 'E-BARMM page'],
		matchMpw(mpwQuery(request.nextUrl.searchParams)).map((p) => [
			p.code,
			p.title,
			p.year,
			fundLabel(p.fund),
			CATEGORIES[p.category ?? ''] ?? p.category,
			p.kind,
			p.cost,
			p.costNote,
			p.status,
			p.contractor,
			p.length,
			p.location,
			p.townName,
			p.areaName,
			p.office,
			p.at ? 'yes' : 'no',
			p.at?.[0],
			p.at?.[1],
			p.act?.year,
			p.act?.name,
			p.act?.amount,
			p.act?.sourcePage,
			p.act?.notice?.ref,
			ebarmmHref(p),
		]),
	)
}
