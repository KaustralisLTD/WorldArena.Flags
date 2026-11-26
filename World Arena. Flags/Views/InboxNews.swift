import SwiftUI

struct InboxNews: Codable {
    struct Copy: Codable {
        let title: String
        let body: String
        let button: String
        let imageAlt: String
        let imagePath: String
    }
    let action: String
    let copy: [String: Copy]
    func localized(_ language: String) -> Copy? {
        let normalized = language.replacingOccurrences(of: "_", with: "-")
        let code = normalized == "zh" ? "zh-Hans" : normalized
        return copy[code] ?? copy[code.components(separatedBy: "-").first ?? code] ?? copy["en"]
    }
    func imageURL(for copy: Copy) -> URL? {
        guard copy.imagePath.hasPrefix("/news/"), copy.imagePath.hasSuffix(".png"),
              !copy.imagePath.contains(".."), !copy.imagePath.contains("?"), !copy.imagePath.contains("#"),
              !copy.imagePath.contains("%"), !copy.imagePath.contains("\\") else { return nil }
        return URL(string: "https://flags.worldarena.games/api/v1/news-assets" + String(copy.imagePath.dropFirst("/news".count)))
    }
}

struct InboxNewsContent: View {
    let news: InboxNews
    @ObservedObject private var language = LocalizationManager.shared
    @State private var showSettings = false
    var body: some View {
        if let copy = news.localized(language.currentBundleLanguageCode) {
            VStack(alignment: .leading, spacing: 20) {
                Image(systemName: "megaphone.fill").font(.largeTitle).foregroundStyle(.blue)
                Text(copy.title).font(.title2.bold())
                Text(copy.body).font(.body).fixedSize(horizontal: false, vertical: true)
                if let url = news.imageURL(for: copy) {
                    AsyncImage(url: url) { phase in
                        switch phase {
                        case .success(let image):
                            image.resizable().scaledToFit()
                                .accessibilityLabel(copy.imageAlt)
                        case .failure:
                            Label(copy.imageAlt, systemImage: "photo").font(.callout).foregroundStyle(.secondary)
                        default:
                            ProgressView().frame(maxWidth: .infinity).padding(24)
                        }
                    }.clipShape(RoundedRectangle(cornerRadius: 18))
                        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.primary.opacity(0.12), lineWidth: 1))
                }
                if news.action == "country-facts-settings" {
                    Button { showSettings = true } label: {
                        Label(copy.button, systemImage: "map.fill")
                            .font(.headline).frame(maxWidth: .infinity).padding(.vertical, 10)
                    }.buttonStyle(.borderedProminent)
                        .accessibilityIdentifier("news.configureMap")
                }
            }
            .sheet(isPresented: $showSettings) { CountryFactsSettings(highlightMap: true) }
        }
    }
}
