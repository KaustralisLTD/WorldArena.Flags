import SwiftUI
import MapKit

/// Interactive map is presented outside the animated quiz card.
struct CountryAtlasView: View {
    let coordinate: CLLocationCoordinate2D
    let countryCode: String
    var countryName: String = ""
    @Environment(\.dismiss) private var dismiss
    @State private var scope = 1
    private var name: String { countryName.isEmpty ? countryCode : countryName }
    private func text(_ key: String) -> String { LocalizationManager.shared.localizedString(key) }
    var body: some View {
        NavigationView {
            VStack(spacing: 0) {
                Picker(text("facts.map"), selection: $scope) {
                    Text(name).tag(0)
                    Text(text("Region")).tag(1)
                    Text(text("All Regions")).tag(2)
                }
                .pickerStyle(.segmented).padding()
                .accessibilityIdentifier("atlas.scope")
                CountryAtlasMap(coordinate: coordinate, countryCode: countryCode, countryName: name, scope: scope)
                    .accessibilityIdentifier("atlas.map")
                Link("© OpenStreetMap", destination: URL(string: "https://www.openstreetmap.org/copyright")!)
                    .font(.caption2).padding(8)
            }
            .navigationTitle(name).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) {
                Button(text("friends.requests.done")) { dismiss() }.accessibilityIdentifier("atlas.done")
            } }
        }.navigationViewStyle(.stack)
    }
}

private struct CountryAtlasMap: UIViewRepresentable {
    let coordinate: CLLocationCoordinate2D
    let countryCode: String
    let countryName: String
    let scope: Int
    final class Coordinator: NSObject, MKMapViewDelegate {
        var scope: Int?
        func mapView(_ mapView: MKMapView, rendererFor overlay: MKOverlay) -> MKOverlayRenderer {
            guard let polygon = overlay as? MKPolygon else { return MKOverlayRenderer(overlay: overlay) }
            let renderer = MKPolygonRenderer(polygon: polygon)
            renderer.fillColor = UIColor.systemBlue.withAlphaComponent(0.22)
            renderer.strokeColor = .systemBlue
            renderer.lineWidth = 2
            return renderer
        }
    }
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> MKMapView {
        let map = MKMapView()
        map.delegate = context.coordinator
        map.isRotateEnabled = false
        map.isPitchEnabled = false
        map.pointOfInterestFilter = .excludingAll
        for rings in CountryFactBoundaries.polygons(for: countryCode) {
            let shapes = rings.compactMap { ring -> MKPolygon? in
                let coords = ring.filter { $0.count >= 2 }.map { CLLocationCoordinate2D(latitude: $0[1], longitude: $0[0]) }
                guard coords.count >= 3 else { return nil }
                return MKPolygon(coordinates: coords, count: coords.count)
            }
            if let outer = shapes.first {
                map.addOverlay(MKPolygon(points: outer.points(), count: outer.pointCount, interiorPolygons: Array(shapes.dropFirst())))
            }
        }
        let pin = MKPointAnnotation()
        pin.coordinate = coordinate
        pin.title = countryName
        map.addAnnotation(pin)
        return map
    }
    func updateUIView(_ map: MKMapView, context: Context) {
        guard context.coordinator.scope != scope else { return }
        context.coordinator.scope = scope
        if scope == 2 {
            map.setVisibleMapRect(.world, edgePadding: UIEdgeInsets(top: 24, left: 24, bottom: 24, right: 24), animated: false)
        } else if scope == 0, let rect = CountryFactBoundaries.focusRect(polygons: CountryFactBoundaries.polygons(for: countryCode), near: coordinate) {
            map.setVisibleMapRect(rect, edgePadding: UIEdgeInsets(top: 48, left: 32, bottom: 48, right: 32), animated: false)
        } else {
            map.setRegion(MKCoordinateRegion(center: coordinate, span: MKCoordinateSpan(latitudeDelta: 55, longitudeDelta: 70)), animated: false)
        }
    }
    static func dismantleUIView(_ map: MKMapView, coordinator: Coordinator) {
        map.delegate = nil
        map.removeOverlays(map.overlays)
    }
}
