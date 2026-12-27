// Reads the text on scanned pages with macOS's own recogniser, for scans.py.
//
// Image paths come in on stdin, one a line; one JSON line goes out for each: how far the page was turned, and every
// line of text (its 3 likeliest readings) with its box, 0 to 1 from the top left. It stays running because loading the
// recogniser takes about a minute the first time.
//
// Build:  swiftc -O read_scan.swift -o <anywhere outside the repo>
import Foundation
import ImageIO
import Vision

func lines(_ image: CGImage, _ turn: CGImagePropertyOrientation, _ level: VNRequestTextRecognitionLevel, _ smallest: Float) -> [VNRecognizedTextObservation] {
	let request = VNRecognizeTextRequest()
	request.recognitionLevel = level
	request.usesLanguageCorrection = false
	request.recognitionLanguages = ["en-US"]
	request.minimumTextHeight = smallest
	try? VNImageRequestHandler(cgImage: image, orientation: turn, options: [:]).perform([request])
	return request.results ?? []
}

/// The image turned upright, scaled.
func upright(_ image: CGImage, _ degrees: Int, _ scale: Double) -> CGImage? {
	let w = Double(image.width) * scale, h = Double(image.height) * scale
	let side = degrees % 180 != 0
	guard let c = CGContext(data: nil, width: Int(side ? h : w), height: Int(side ? w : h), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return nil }
	c.interpolationQuality = .high
	c.translateBy(x: Double(c.width) / 2, y: Double(c.height) / 2)
	c.rotate(by: Double(degrees) * .pi / 180)
	c.draw(image, in: CGRect(x: -w / 2, y: -h / 2, width: w, height: h))
	return c.makeImage()
}

let word = #"^(\(?\d{1,3}([.,]\d{3})+([.,]\d\d)?\)?|[A-Za-z]{5,})$"#

while let path = readLine() {
	autoreleasepool {
		var out: [String: Any] = ["file": path, "turn": 0, "lines": []]
		defer { print(String(data: try! JSONSerialization.data(withJSONObject: out), encoding: .utf8)!); fflush(stdout) }
		guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil), let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { return }
		// The way up. It reads text at any angle, so two looks (lying flat and on its side) each vote with the direction their
		// lines of whole words and figures run in, counted in quarter turns.
		guard let small = upright(image, 0, min(1, 1800 / Double(max(image.width, image.height)))) else { return }
		var votes = [0, 0, 0, 0]
		for (orientation, quarter) in [(CGImagePropertyOrientation.up, 0), (.left, 1)] {
			let w = Double(quarter == 0 ? small.width : small.height), h = Double(quarter == 0 ? small.height : small.width)
			for line in lines(small, orientation, .accurate, 0.006) {
				let whole = line.topCandidates(1)[0].string.components(separatedBy: .whitespaces).filter { $0.range(of: word, options: .regularExpression) != nil }.count
				let angle = atan2((line.topRight.y - line.topLeft.y) * h, (line.topRight.x - line.topLeft.x) * w)
				votes[((quarter - Int((angle / (.pi / 2)).rounded())) % 4 + 4) % 4] += whole
			}
		}
		let turn = votes.firstIndex(of: votes.max()!)! * 90
		out["votes"] = votes
		guard let page = upright(image, turn, 1) else { return }
		// In 9 overlapping tiles: the figures on a statement 24 columns wide are too small to read in one look.
		let W = Double(page.width), H = Double(page.height)
		var found: [[String: Any]] = []
		for iy in 0..<3 {
			for ix in 0..<3 {
				let x0 = max(0, (Double(ix) / 3 - 0.045) * W), y0 = max(0, (Double(iy) / 3 - 0.02) * H)
				let x1 = min(W, (Double(ix + 1) / 3 + 0.045) * W), y1 = min(H, (Double(iy + 1) / 3 + 0.02) * H)
				guard let tile = page.cropping(to: CGRect(x: x0, y: y0, width: x1 - x0, height: y1 - y0)) else { continue }
				let w = Double(tile.width), h = Double(tile.height)
				for line in lines(tile, .up, .accurate, 0.008) {
					let b = line.boundingBox
					// A figure cut by the tile's edge is whole in the next tile.
					if (ix > 0 && b.minX < 0.002) || (ix < 2 && b.maxX > 0.998) { continue }
					found.append(["t": line.topCandidates(3).map { $0.string }, "x": (x0 + b.minX * w) / W, "y": (y0 + (1 - b.maxY) * h) / H, "w": b.width * w / W, "h": b.height * h / H])
				}
			}
		}
		out["turn"] = turn
		out["lines"] = found
		out["size"] = [page.width, page.height]
	}
}
