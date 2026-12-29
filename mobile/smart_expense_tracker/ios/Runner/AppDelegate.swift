import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    if let registrar = engineBridge.pluginRegistry.registrar(forPlugin: "ReportShare") {
      let channel = FlutterMethodChannel(name: "expense_tracker/report_share", binaryMessenger: registrar.messenger())
      channel.setMethodCallHandler { call, result in
        guard call.method == "shareCsv" else {
          result(FlutterMethodNotImplemented)
          return
        }
        let window = UIApplication.shared.connectedScenes
          .compactMap { $0 as? UIWindowScene }
          .filter { $0.activationState == .foregroundActive }
          .flatMap { $0.windows }
          .first { $0.isKeyWindow }
        guard let bytes = call.arguments as? FlutterStandardTypedData,
              var presenter = window?.rootViewController else {
          result(FlutterError(code: "invalid_data", message: "CSV data or display is unavailable.", details: nil))
          return
        }
        do {
          let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
          try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
          let file = directory.appendingPathComponent("expense-report.csv")
          try bytes.data.write(to: file, options: .atomic)
          while let next = presenter.presentedViewController { presenter = next }
          let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
          if let popover = sheet.popoverPresentationController {
            popover.sourceView = presenter.view
            popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
          }
          sheet.completionWithItemsHandler = { _, _, _, _ in
            try? FileManager.default.removeItem(at: directory)
          }
          presenter.present(sheet, animated: true)
          result(nil)
        } catch {
          result(FlutterError(code: "share_failed", message: "Could not share report.", details: nil))
        }
      }
    }
  }
}
