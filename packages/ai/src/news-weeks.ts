/* Written by datasets/news/scripts/store.py: every week of the news, imported so it is bundled wherever the assistant runs. */
import week20261012 from '../../../datasets/news/weeks/2026-10-12.json'
import week20261019 from '../../../datasets/news/weeks/2026-10-19.json'
import week20261026 from '../../../datasets/news/weeks/2026-10-26.json'
import week20261102 from '../../../datasets/news/weeks/2026-11-02.json'
import week20261109 from '../../../datasets/news/weeks/2026-11-09.json'
import week20261116 from '../../../datasets/news/weeks/2026-11-16.json'
import week20261123 from '../../../datasets/news/weeks/2026-11-23.json'
import week20261130 from '../../../datasets/news/weeks/2026-11-30.json'
import week20261207 from '../../../datasets/news/weeks/2026-12-07.json'
import week20261214 from '../../../datasets/news/weeks/2026-12-14.json'
import week20261221 from '../../../datasets/news/weeks/2026-12-21.json'
import week20261228 from '../../../datasets/news/weeks/2026-12-28.json'

export const NEWS_WEEKS: Record<string, unknown> = {
	'2026-10-12': week20261012,
	'2026-10-19': week20261019,
	'2026-10-26': week20261026,
	'2026-11-02': week20261102,
	'2026-11-09': week20261109,
	'2026-11-16': week20261116,
	'2026-11-23': week20261123,
	'2026-11-30': week20261130,
	'2026-12-07': week20261207,
	'2026-12-14': week20261214,
	'2026-12-21': week20261221,
	'2026-12-28': week20261228,
}
