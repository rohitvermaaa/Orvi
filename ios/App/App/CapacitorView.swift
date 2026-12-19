import SwiftUI
import Capacitor
import UserNotifications

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        OrviController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class OrviController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(OrviDevice())
    }
}

@objc(OrviDevice)
public class OrviDevice: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "OrviDevice"
    public let jsName = "OrviDevice"
    public let pluginMethods = ["authorize","update","test"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private let center = UNUserNotificationCenter.current()
    private func message(_ body: String) -> UNMutableNotificationContent {
        let content = UNMutableNotificationContent()
        content.title = "Orvi"
        content.body = body
        content.sound = .default
        return content
    }

    @objc func authorize(_ call: CAPPluginCall) {
        center.requestAuthorization(options: [.alert, .sound]) { allowed, _ in
            call.resolve(["allowed":allowed])
        }
    }

    @objc func test(_ call: CAPPluginCall) {
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 5, repeats: false)
        center.add(UNNotificationRequest(identifier:"orvi-test",content:message("Your reminders are ready."),trigger:trigger)) { error in
            if let error = error { call.reject(error.localizedDescription) }
            else { call.resolve() }
        }
    }

    @objc func update(_ call: CAPPluginCall) {
        let ids = (0..<60).map { "orvi-\($0)" }
        center.removePendingNotificationRequests(withIdentifiers: ids)
        let entries = call.getArray("alerts", JSObject.self) ?? []
        let group = DispatchGroup()
        let errors = NSLock()
        var failed = false
        for (id,item) in zip(ids,entries) {
            guard let ms = item["ms"] as? NSNumber, let body = item["body"] as? String else { continue }
            let date = Date(timeIntervalSince1970: ms.doubleValue / 1000)
            guard date > Date() else { continue }
            let components = Calendar.current.dateComponents([.year,.month,.day,.hour,.minute], from:date)
            let trigger = UNCalendarNotificationTrigger(dateMatching:components,repeats:false)
            group.enter()
            center.add(UNNotificationRequest(identifier:id,content:message(body),trigger:trigger)) { error in
                if error != nil { errors.lock(); failed = true; errors.unlock() }
                group.leave()
            }
        }
        group.notify(queue:.main) {
            if failed { call.reject("Notification scheduling failed") }
            else { call.resolve() }
        }
    }
}
