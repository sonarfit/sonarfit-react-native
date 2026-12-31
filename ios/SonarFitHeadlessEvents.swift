import Foundation
import React
import SonarFitKit

/// Sends the headless watch stream (`SonarFit.observeHeadlessDetection`) to JavaScript.
/// Observing starts with the first JS listener and stops when the last one is removed.
@objc(SonarFitHeadlessEvents)
class SonarFitHeadlessEvents: RCTEventEmitter {

    static let eventName = "SonarFitHeadlessEvent"
    private var listening = false

    @objc
    override static func requiresMainQueueSetup() -> Bool { false }

    override func supportedEvents() -> [String]! { [Self.eventName] }

    override func startObserving() {
        listening = true
        SonarFit.observeHeadlessDetection { [weak self] event in
            guard let body = Self.body(for: event) else { return }
            DispatchQueue.main.async {
                guard let self = self, self.listening else { return }
                self.sendEvent(withName: Self.eventName, body: body)
            }
        }
    }

    override func stopObserving() {
        listening = false
        SonarFit.observeHeadlessDetection(nil)
    }

    override func invalidate() {
        if listening { stopObserving() }
        super.invalidate()
    }

    /// One event as a plain object; nil for an event this version does not know.
    static func body(for event: SonarFitHeadlessEvent) -> [String: Any]? {
        var m: [String: Any] = [:]
        switch event {
        case .workoutStarted:
            m["type"] = "workoutStarted"
        case .setStarted(let exercise, let targetReps, let setIndex):
            m["type"] = "setStarted"; m["exercise"] = exercise.rawValue
            m["targetReps"] = targetReps; m["setIndex"] = setIndex
        case .rep(let count, let setIndex):
            m["type"] = "rep"; m["count"] = count; m["setIndex"] = setIndex
        case .repEvent(let e):
            m["type"] = "repEvent"; m["setIndex"] = e.setIndex; m["kind"] = e.kind.rawValue
            m["at"] = e.at; m["confidence"] = e.confidence; m["standing"] = e.standing
        case .setEnded(let result, let setIndex):
            m["type"] = "setEnded"; m["setIndex"] = setIndex
            m["exercise"] = result.exercise.rawValue; m["reps"] = result.reps
            m["targetReps"] = result.targetReps; m["duration"] = result.duration
            m["startedAt"] = result.startedAt.timeIntervalSince1970
            m["endReason"] = result.endReason.rawValue
            if let t = result.lastRepAt { m["lastRepAt"] = t }
            m["repRecords"] = result.repRecords.map { ["at": $0.at, "confidence": $0.confidence] }
        case .setCancelled(let setIndex):
            m["type"] = "setCancelled"; m["setIndex"] = setIndex
        case .workoutEnded(let setsCounted):
            m["type"] = "workoutEnded"; m["setsCounted"] = setsCounted
        case .setData(let data, let exercise):
            m["type"] = "setData"; m["setIndex"] = data.setIndex; m["exercise"] = data.exercise.rawValue
            m["setData"] = data.dictionary; m["exerciseData"] = exercise.dictionary
        case .workoutData(let exercises):
            m["type"] = "workoutData"
            m["workoutData"] = exercises.map { $0.dictionary }.filter { !$0.isEmpty }
        @unknown default:
            return nil
        }
        return m
    }
}
