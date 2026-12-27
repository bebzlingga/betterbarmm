#!/usr/bin/env python3
"""Find and cut out the totals in a scanned FAR No. 1, to be read by eye into readings.txt.

Most offices post their Statement of Appropriations, Allotments, Obligations,
Disbursements and Balances as a photograph of a signed page, so there is no text
to read. A recogniser alone gets too many digits of a faint 24-column table
wrong, so it only finds the row (read_scan.swift, macOS's own, so this runs on a
Mac only); a person or a model reads the row, and fetch_figures.py keeps the
reading only if the statement's own sums prove it.

  scans.py find <report.pdf> [pages]       each page's form number, and how far down its totals are
  scans.py crop <out.png> <report.pdf>:<page>:<how far down> ...
                                           those rows, each in 2 halves, wide enough to read

The reports are in fetch_seal.py's cache, named as readings.txt names them.
Needs pdfinfo, pdftoppm and ffmpeg.
"""
import json, pathlib, re, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
TOOLS = pathlib.Path.home() / '.cache/betterbarmm'
DPI = '330'
TURN = {0: 'null', 90: 'transpose=2', 180: 'hflip,vflip', 270: 'transpose=1'}


def reader():
	"""read_scan.swift, built once outside the repo and again whenever it changes."""
	tool, source = TOOLS / 'read_scan', HERE / 'read_scan.swift'
	if not tool.exists() or tool.stat().st_mtime < source.stat().st_mtime:
		TOOLS.mkdir(parents=True, exist_ok=True)
		subprocess.run(['swiftc', '-O', str(source), '-o', str(tool)], check=True)
	return str(tool)


def draw(pdf, n, out):
	subprocess.run(['pdftoppm', '-r', DPI, '-f', str(n), '-l', str(n), '-gray', '-singlefile', str(pdf), out], check=True, capture_output=True)
	return f'{out}.pgm'


def pages(pdf, last):
	"""The lines of text on a PDF's first pages, read once and kept beside it."""
	pdf = pathlib.Path(pdf)
	last = min(last, int(re.search(r'^Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(pdf)], capture_output=True, text=True).stdout, re.M)[1]))
	kept = lambda n: pdf.with_name(f'{pdf.stem}-{n:03d}.json')
	todo = [n for n in range(1, last + 1) if not kept(n).exists()]
	if todo:
		with tempfile.TemporaryDirectory() as tmp:
			names = {draw(pdf, n, f'{tmp}/{n}'): n for n in todo}
			out = subprocess.run([reader()], input='\n'.join(names) + '\n', capture_output=True, text=True, check=True).stdout
			for line in out.splitlines():
				page = json.loads(line)
				kept(names[page.pop('file')]).write_text(json.dumps(page))
	return [json.loads(kept(n).read_text()) for n in range(1, last + 1)]


def lean(page):
	"""How far a page leans, in height for each width: the lean at which its figures fall into the fewest, fullest rows."""
	dots = [(l['x'] + l['w'] / 2, l['y'] + l['h'] / 2) for l in page['lines'] if re.search(r'\d[.,]\d{3}', l['t'][0])]
	if len(dots) < 8:
		return 0.0
	def crowding(s):
		bins = {}
		for x, y in dots:
			k = int((y - s * x) / 0.0025)
			bins[k] = bins.get(k, 0) + 1
		return sum(v * v for v in bins.values())
	return max((s / 1000 for s in range(-40, 41)), key=crowding)


def find(pdf, last=15):
	for n, page in enumerate(pages(pdf, last), 1):
		s = lean(page)
		top = ' '.join(l['t'][0] for l in sorted(page['lines'], key=lambda l: l['y'])[:14])
		form = re.search(r'[BF]A[RHK]\s*N?[Oo0]?\.?\s*\d\s*-?\s*[A-C]?\b', top)
		# At the left: the columns are headed "Total" too.
		totals = [f"{l['t'][0][:30]} {l['y'] + l['h'] / 2 - s * (l['x'] + l['w'] / 2):.3f}" for l in page['lines'] if l['x'] < 0.4 and 'TOTAL' in l['t'][0].upper()]
		print(f"{n:3d}  {form[0] if form else '-':12s} {'; '.join(totals[-3:])}")


def crop(out, wanted):
	with tempfile.TemporaryDirectory() as tmp:
		parts = []
		for i, one in enumerate(wanted):
			pdf, n, y = one.rsplit(':', 2)
			page = pages(pdf, int(n))[int(n) - 1]
			(w, h), s = page['size'], lean(page)
			wide, tall = int(w * 0.52), int(h * 0.06)
			halves = []
			for k, x in enumerate((0, w - wide)):
				top = int(max(0, min(h - tall, (float(y) + s * (x + wide / 2) / w) * h - tall / 3)))
				halves.append(f"[0]{TURN[page['turn']]},crop={wide}:{tall}:{x}:{top},scale=2000:-2,setsar=1,pad=iw:ih+{4 + 10 * k}:0:0:color=black[v{k}]")
			parts.append(f'{tmp}/{i}.png')
			subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', draw(pdf, n, f'{tmp}/{i}'), '-filter_complex', ';'.join(halves) + ';[v0][v1]vstack', parts[-1]], check=True)
		stack = ['-filter_complex', f'vstack=inputs={len(parts)}'] if len(parts) > 1 else []
		subprocess.run(['ffmpeg', '-v', 'error', '-y', *(a for p in parts for a in ('-i', p)), *stack, out], check=True)


if __name__ == '__main__':
	if len(sys.argv) > 2 and sys.argv[1] == 'find':
		find(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 15)
	elif len(sys.argv) > 3 and sys.argv[1] == 'crop':
		crop(sys.argv[2], sys.argv[3:])
	else:
		sys.exit(__doc__)
