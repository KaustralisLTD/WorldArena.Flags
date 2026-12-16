import SwiftUI
import MapKit
import ImageIO

struct FBucksFirstRewardCard: View {
    @AppStorage("education.fbucks.pending") private var pending = false
    @AppStorage("education.fbucks.seen") private var seen = false
    @State private var showShop = false
    private func text(_ key: String) -> String { LocalizationManager.shared.localizedString("education.fbucks." + key) }
    var body: some View {
        Group {
            if pending && !seen {
                VStack(alignment: .leading, spacing: 14) {
                    Label(text("title"), systemImage: "sparkles").font(.headline)
                    Text(text("body"))
                    Button(text("shop")) { showShop = true }.buttonStyle(.borderedProminent).accessibilityIdentifier("education.fbucks.openShop")
                    Button(text("done")) { seen = true; pending = false }
                }.padding(20).frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.indigo.opacity(0.08), in: RoundedRectangle(cornerRadius: 20))
            }
        }
        .sheet(isPresented: $showShop, onDismiss: { seen = true; pending = false }) { FBucksInfoView(initialTab: 3) }
    }
}
struct CountryFactsSettingsEntry: View {
    @State private var show = false
    var body: some View {
        Button { show = true } label: {
            Label(LocalizationManager.shared.localizedString("facts.settings"), systemImage: "globe")
                .frame(maxWidth: .infinity).padding(16)
        }.buttonStyle(.bordered).padding(.horizontal, 20)
            .sheet(isPresented: $show) { CountryFactsSettings() }
    }
}
struct CountryFactsSettings: View {
    var highlightMap = false
    @Environment(\.dismiss) private var dismiss
    @AppStorage("facts.capital") private var capital = true
    @AppStorage("facts.population") private var population = true
    @AppStorage("facts.area") private var area = true
    @AppStorage("facts.region") private var region = true
    @AppStorage("facts.map") private var map = false
    private func text(_ key: String) -> String { LocalizationManager.shared.localizedString("facts." + key) }
    var body: some View {
        NavigationView {
            Form {
                Section(footer: Text(text("explanation"))) {
                    Toggle(text("capital"), isOn: $capital)
                    Toggle(text("population"), isOn: $population)
                    Toggle(text("area"), isOn: $area)
                    Toggle(text("region"), isOn: $region)
                    Toggle(text("map"), isOn: $map)
                        .accessibilityIdentifier("facts.map.toggle")
                        .listRowBackground(highlightMap ? Color.blue.opacity(0.10) : Color(UIColor.secondarySystemGroupedBackground))
                        .overlay(RoundedRectangle(cornerRadius: 8).stroke(highlightMap ? Color.blue : .clear, lineWidth: 2).padding(-5).allowsHitTesting(false))
                }
            }.accessibilityIdentifier("facts.settings.form").navigationTitle(text("settings")).navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button { dismiss() } label: { Image(systemName: "checkmark").font(.body.weight(.semibold)) }.accessibilityLabel(LocalizationManager.shared.localizedString("friends.requests.done")).accessibilityIdentifier("facts.settings.done") } }
        }.navigationViewStyle(.stack)
    }
}
/// Static imagery keeps MapKit's interactive view out of the flipping quiz card.
struct CountryFactMap: View {
    let coordinates: [Double]?
    let countryCode: String
    var countryName: String = ""
    var onAtlasPresentationChanged: (Bool) -> Void = { _ in }
    @Environment(\.colorScheme) private var colorScheme
    @State private var showAtlas = false
    @State private var detailed = false
    @State private var snapshot: UIImage?
    @State private var snapshotter: MKMapSnapshotter?
    @State private var requestID = UUID()
    private static let images: NSCache<NSString, UIImage> = {
        let cache = NSCache<NSString, UIImage>(); cache.totalCostLimit = 24 * 1024 * 1024; return cache
    }()

    private var coordinate: CLLocationCoordinate2D? {
        guard let coordinates, coordinates.count >= 2,
              coordinates[0].isFinite, coordinates[1].isFinite,
              (-90...90).contains(coordinates[0]),
              (-180...180).contains(coordinates[1]) else { return nil }
        return CLLocationCoordinate2D(latitude: coordinates[0], longitude: coordinates[1])
    }

    var body: some View {
        if let coordinate {
            VStack(alignment: .trailing, spacing: 2) {
                GeometryReader { geometry in
                    ZStack {
                        Color(uiColor: .tertiarySystemFill)
                        if let snapshot {
                            Image(uiImage: snapshot).resizable().scaledToFit()
                        } else {
                            Image(systemName: "map").font(.title2).foregroundStyle(.secondary)
                        }
                    }
                    .task(id: "\(countryCode):\(coordinate.latitude):\(coordinate.longitude):\(geometry.size.width):\(colorScheme)") {
                        await loadSnapshot(coordinate: coordinate, size: geometry.size)
                    }
                }
                .frame(height: 130)
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(alignment: .bottomTrailing) {
                    Button {
                        onAtlasPresentationChanged(true)
                        showAtlas = true
                    } label: {
                        Image(systemName: "arrow.up.left.and.arrow.down.right")
                            .font(.body.weight(.semibold)).padding(12)
                            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 10))
                    }
                    .buttonStyle(.plain).padding(6)
                    .accessibilityLabel(LocalizationManager.shared.localizedString("facts.map"))
                    .accessibilityIdentifier("quiz.expandMap")
                }
                .sheet(isPresented: $showAtlas, onDismiss: { onAtlasPresentationChanged(false) }) {
                    CountryAtlasView(coordinate: coordinate, countryCode: countryCode, countryName: countryName)
                }
                if detailed {
                    Link("© OpenStreetMap", destination: URL(string: "https://www.openstreetmap.org/copyright")!)
                        .font(.system(size: 9))
                        .foregroundStyle(.secondary)
                        .padding(.trailing, 4)
                }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(LocalizationManager.shared.localizedString("facts.map"))
            .accessibilityIdentifier("quiz.countryMap")
            .accessibilityValue(snapshot == nil ? "loading" : "ready")
            .onDisappear {
                // Invalidate before cancellation: an old completion must never update a new card.
                requestID = UUID()
                snapshotter?.cancel()
                snapshotter = nil
            }
        }
    }

    @MainActor
    private func loadSnapshot(coordinate: CLLocationCoordinate2D, size: CGSize) async {
        let id = UUID()
        requestID = id
        snapshotter?.cancel()
        snapshotter = nil
        guard size.width.isFinite, size.width > 0 else { return }
        let dark = colorScheme == .dark
        let key = CardMapCache.Key(code: countryCode.uppercased(), center: coordinate,
                                   width: min(size.width, 720), dark: dark)
        let cacheKey = "\(key.identifier):\(Locale.preferredLanguages.joined(separator: ","))" as NSString
        // A warm flip must not touch the geometry, map renderer or disk.
        if let cached = Self.images.object(forKey: cacheKey) {
            detailed = CountryFactBoundaries.hasDetailedBoundary(for: countryCode)
            snapshot = cached
            return
        }
        snapshot = nil
        detailed = false
        let preview = await CardMapCache.shared.preview(for: key)
        guard !Task.isCancelled, requestID == id else { return }
        detailed = preview.detailed
        snapshot = preview.image
        let options = MKMapSnapshotter.Options()
        if let rect = preview.rect {
            options.mapRect = rect
        } else {
            options.region = MKCoordinateRegion(center: coordinate,
                span: MKCoordinateSpan(latitudeDelta: 3, longitudeDelta: 3))
        }
        options.size = key.size
        options.scale = 2
        options.traitCollection = UITraitCollection(userInterfaceStyle: dark ? .dark : .light)
        let renderer = MKMapSnapshotter(options: options)
        snapshotter = renderer
        defer { if requestID == id { snapshotter = nil } }
        guard let result = try? await renderer.start(), !Task.isCancelled, requestID == id else { return }
        let image = await CardMapCache.shared.draw(result, for: key)
        guard !Task.isCancelled, requestID == id else { return }
        snapshot = image
        Self.images.setObject(image, forKey: cacheKey, cost: image.cgImage.map { $0.bytesPerRow * $0.height } ?? 0)
    }
}

/// Only our bundled contours go to disk. MapKit snapshots stay in the in-memory cache.
actor CardMapCache {
    static let shared = CardMapCache(directory: FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first)
    struct Key {
        let code: String
        let center: CLLocationCoordinate2D
        let width: CGFloat
        let dark: Bool
        var size: CGSize { CGSize(width: (width * 2).rounded(.up) / 2, height: 130) }
        var identifier: String { "card-v1-\(code)-\(center.latitude)-\(center.longitude)-\(size.width)-\(dark)" }
    }
    final class Preview: Sendable {
        let rect: MKMapRect?
        let image: UIImage?
        let detailed: Bool
        init(rect: MKMapRect?, image: UIImage?, detailed: Bool) {
            self.rect = rect
            self.image = image
            self.detailed = detailed
        }
    }
    private let directory: URL?
    private let memory = NSCache<NSString, Preview>()

    init(directory: URL?) {
        self.directory = directory
        memory.totalCostLimit = 12 * 1024 * 1024
        memory.countLimit = 24
    }

    func draw(_ map: MKMapSnapshotter.Snapshot, for key: Key) -> UIImage {
        let style = UITraitCollection(userInterfaceStyle: key.dark ? .dark : .light)
        var output = map.image
        style.performAsCurrent {
            output = CountryFactBoundaries.draw(polygons: CountryFactBoundaries.polygons(for: key.code), on: map)
        }
        return output
    }

    // Persist the viewport alongside the outline so the first flip after a
    // relaunch needs neither JSON decoding nor a walk of the 36k Russian vertices.
    private struct DiskEntry: Codable {
        let x, y, width, height: Double
        let png: Data
        let detailed: Bool

        func preview(size: CGSize) -> Preview? {
            guard x.isFinite, y.isFinite, width.isFinite, height.isFinite, width > 0, height > 0,
                  let source = CGImageSourceCreateWithData(png as CFData, nil),
                  let bitmap = CGImageSourceCreateImageAtIndex(source, 0, [kCGImageSourceShouldCacheImmediately: true] as CFDictionary),
                  bitmap.width == Int(size.width * 2), bitmap.height == Int(size.height * 2) else { return nil }
            return Preview(rect: MKMapRect(x: x, y: y, width: width, height: height),
                           image: UIImage(cgImage: bitmap, scale: 2, orientation: .up), detailed: detailed)
        }
    }

    func preview(for key: Key) -> Preview {
        let name = key.identifier as NSString
        if let cached = memory.object(forKey: name) { return cached }
        let url = key.code == "RUS" ? directory?.appendingPathComponent(key.identifier + ".plist") : nil
        let preview: Preview
        if let url, let data = try? Data(contentsOf: url),
           let entry = try? PropertyListDecoder().decode(DiskEntry.self, from: data),
           let saved = entry.preview(size: key.size) {
            preview = saved
        } else {
            let polygons = CountryFactBoundaries.polygons(for: key.code)
            let detailed = CountryFactBoundaries.hasDetailedBoundary(for: key.code)
            guard let rect = CountryFactBoundaries.viewport(polygons: polygons, near: key.center, size: key.size) else {
                return Preview(rect: nil, image: nil, detailed: detailed)
            }
            let image = CountryFactBoundaries.offlineImage(polygons: polygons, rect: rect, size: key.size, dark: key.dark)
            preview = Preview(rect: rect, image: image, detailed: detailed)
            if let url, let png = image.pngData() {
                let entry = DiskEntry(x: rect.minX, y: rect.minY, width: rect.width, height: rect.height,
                                      png: png, detailed: detailed)
                try? PropertyListEncoder().encode(entry).write(to: url, options: .atomic)
            }
        }
        memory.setObject(preview, forKey: name, cost: preview.image?.cgImage.map { $0.bytesPerRow * $0.height } ?? 0)
        return preview
    }
}

// Bundled Natural Earth outlines, with separately licensed detailed OpenStreetMap land contours.
// Rings retain their holes and detached islands; only the selected country is drawn.
enum CountryFactBoundaries {
    typealias Polygon = [[[Double]]]
    private static func load(_ resource: String) -> [String: [Polygon]] {
        guard let url = Bundle.main.url(forResource: resource, withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let decoded = try? JSONDecoder().decode([String: [Polygon]].self, from: data) else { return [:] }
        return decoded
    }
    private static let countries = load("country-boundaries")
    private static let detailedCountries = load("country-boundaries-detailed")
    static func hasDetailedBoundary(for code: String) -> Bool {
        detailedCountries[code.uppercased()] != nil
    }
    static func polygons(for code: String) -> [Polygon] {
        detailedCountries[code.uppercased()] ?? countries[code.uppercased()] ?? []
    }
    static func focusRect(polygons: [Polygon], near center: CLLocationCoordinate2D) -> MKMapRect? {
        let anchor = MKMapPoint(center)
        let worldWidth = MKMapRect.world.size.width
        let rects = polygons.compactMap { polygon -> MKMapRect? in
            guard let ring = polygon.first, !ring.isEmpty else { return nil }
            var rect = MKMapRect.null
            for pair in ring where pair.count >= 2 {
                var point = MKMapPoint(CLLocationCoordinate2D(latitude: pair[1], longitude: pair[0]))
                // Keep countries crossing the date line in one continuous viewport.
                point.x += ((anchor.x - point.x) / worldWidth).rounded() * worldWidth
                rect = rect.union(MKMapRect(x: point.x, y: point.y, width: 1, height: 1))
            }
            return rect.isNull ? nil : rect
        }
        let whole = rects.reduce(MKMapRect.null) { $0.union($1) }
        if !whole.isNull && whole.width < worldWidth / 12 && whole.height < worldWidth / 12 {
            return whole // Compact archipelagos: include every island, not only the main cluster.
        }
        // Start with the largest landmass, never the island nearest an approximate center.
        // Include neighbouring islands (Tasmania, Japan, Indonesia, Fiji), excluding distant dependencies.
        guard let main = rects.max(by: { $0.width * $0.height < $1.width * $1.height }) else { return nil }
        let reach = max(main.width, main.height) * 0.35
        func sameRect(_ a: MKMapRect, _ b: MKMapRect) -> Bool {
            a.minX == b.minX && a.minY == b.minY && a.width == b.width && a.height == b.height
        }
        var cluster = [main]
        var remaining = rects.filter { !sameRect($0, main) }
        // Flood fill the archipelago instead of clipping islands beyond the first main-island box.
        while true {
            let neighbours = remaining.filter { candidate in
                cluster.contains { $0.insetBy(dx: -reach, dy: -reach).intersects(candidate) }
            }
            guard !neighbours.isEmpty else { break }
            cluster.append(contentsOf: neighbours)
            remaining.removeAll { candidate in neighbours.contains { sameRect($0, candidate) } }
        }
        return cluster.reduce(main) { $0.union($1) }
    }

    static func viewport(polygons: [Polygon], near center: CLLocationCoordinate2D, size: CGSize) -> MKMapRect? {
        guard let rect = focusRect(polygons: polygons, near: center), size.width > 0, size.height > 0 else { return nil }
        let aspect = Double(size.width / size.height)
        let width = max(rect.width * 1.18, rect.height * 1.18 * aspect, 1000)
        let height = max(rect.height * 1.18, width / aspect)
        return MKMapRect(x: rect.midX - width / 2, y: rect.midY - height / 2, width: width, height: height)
    }

    // A card is only 130 points tall. Skip intermediate vertices closer than
    // half a physical pixel on dense rings, keeping all islands and holes.
    private static func drawContours(_ polygons: [Polygon], in cg: CGContext,
                                     project: (CLLocationCoordinate2D) -> CGPoint) {
        for polygon in polygons {
            let path = CGMutablePath()
            for ring in polygon {
                var last: CGPoint?
                for (i, pair) in ring.enumerated() where pair.count >= 2 {
                    let point = project(CLLocationCoordinate2D(latitude: pair[1], longitude: pair[0]))
                    if let last {
                        if ring.count > 32, i > 2, i < ring.count - 1,
                           abs(point.x - last.x) < 0.25, abs(point.y - last.y) < 0.25 { continue }
                        path.addLine(to: point)
                    } else {
                        path.move(to: point)
                    }
                    last = point
                }
                path.closeSubpath()
            }
            cg.addPath(path)
            cg.drawPath(using: .eoFillStroke)
        }
    }

    /// Offline preview uses the same bundled geometry and viewport as the Apple map overlay.
    static func offlineImage(polygons: [Polygon], rect: MKMapRect, size: CGSize, dark: Bool) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 2
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { context in
            (dark ? UIColor(red: 0.07, green: 0.14, blue: 0.21, alpha: 1) : UIColor(red: 0.88, green: 0.95, blue: 0.99, alpha: 1)).setFill()
            context.fill(CGRect(origin: .zero, size: size))
            let cg = context.cgContext
            cg.setFillColor((dark ? UIColor.systemTeal.withAlphaComponent(0.3) : UIColor.systemBlue.withAlphaComponent(0.18)).cgColor)
            cg.setStrokeColor(UIColor.systemBlue.cgColor)
            cg.setLineWidth(1.6)
            cg.setLineJoin(.round)
            drawContours(polygons, in: cg) { coordinate in
                var p = MKMapPoint(coordinate)
                p.x += ((rect.midX - p.x) / MKMapRect.world.width).rounded() * MKMapRect.world.width
                return CGPoint(x: (p.x - rect.minX) / rect.width * size.width,
                               y: (p.y - rect.minY) / rect.height * size.height)
            }
        }
    }

    static func draw(polygons: [Polygon], on snapshot: MKMapSnapshotter.Snapshot) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = snapshot.image.scale
        return UIGraphicsImageRenderer(size: snapshot.image.size, format: format).image { context in
            let origin = snapshot.point(for: CLLocationCoordinate2D(latitude: 0, longitude: 0))
            let east = snapshot.point(for: CLLocationCoordinate2D(latitude: 0, longitude: 1))
            let worldPixels = abs(east.x - origin.x) * 360
            snapshot.image.draw(at: .zero)
            let cg = context.cgContext
            cg.setFillColor(UIColor.systemBlue.withAlphaComponent(0.22).cgColor)
            cg.setStrokeColor(UIColor.systemBlue.cgColor)
            cg.setLineWidth(2)
            cg.setLineJoin(.round)
            let middle = snapshot.image.size.width / 2
            drawContours(polygons, in: cg) { coordinate in
                var point = snapshot.point(for: coordinate)
                if worldPixels.isFinite && worldPixels > 0 {
                    point.x += ((middle - point.x) / worldPixels).rounded() * worldPixels
                }
                return point
            }
        }
    }
}
