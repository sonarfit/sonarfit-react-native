# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.1.1] - 2026-12-31

### Added
- **Headless events in React Native.** `SonarFitSDK.addHeadlessListener` delivers a headless watch workout to your JavaScript: sets starting and ending, the running rep count, and each set's rep data.

## [3.1.0] - 2026-12-29

- Stability improvements.

## [3.0.0] - 2026-12-24

### Added
- **Rep data.** On Apple Watch, every set is described rep by rep: how long the lowering and the lifting took, how far and how fast, and the pauses between. Each set has a summary, and each rep is compared across the sets of the workout. Plain JSON, ready to hand to a coach, human or AI.
  - Pre-built UI: `WorkoutResult.exerciseData`, and `SonarFit.observeRepData` as each set finishes.
  - Headless: `onSetData` on `startRepDetection`; `.setData` and `.workoutData` on `observeHeadlessDetection`.
  - React Native: `result.exerciseData`. Flutter: `WorkoutResult.exerciseData`, and `setData` / `workoutData` on `headlessEvents`.
- **Counting past the target.** Reps the lifter does beyond the target are counted and are in the result and the rep data.

## [2.9.0] - 2026-11-18

### Added
- **Lateral Raise** rep detection on Apple Watch — `WorkoutType.lateralRaise` (`"lateral_raise"`).
- **Front Raise** rep detection on Apple Watch — `WorkoutType.frontRaise` (`"front_raise"`).
- **Chest Fly** rep detection on Apple Watch — `WorkoutType.chestFly` (`"chest_fly"`).

All three are available everywhere the other watch exercises are: `startWorkout`, `startRepDetection`, React Native (`'lateral_raise'`, `'front_raise'`, `'chest_fly'`) and Flutter (`WorkoutType.lateralRaise`, `.frontRaise`, `.chestFly`).

## [2.8.0] - 2026-10-16

### Added
- **Bent-Over Row** rep detection on Apple Watch — `WorkoutType.row` (`"bent_over_row"`), available everywhere the other watch exercises are: `startWorkout`, `startRepDetection`, React Native (`'bent_over_row'`) and Flutter (`WorkoutType.bentOverRow`).

## [2.7.2] - 2026-10-09

- Stability improvements (iOS SDK 2.7.2).

## [2.7.0] - 2026-10-02

### Added
- **A confidence for every rep.** `onRepEvent` on `startRepDetection` — each rep arrives with how sure SonarFit is, and a rep can be withdrawn as the set builds. The running count never goes down.
- **The set ends by itself.** `onSetEnded` — when the lifter has finished, SonarFit reports the confirmed count, every rep's confidence and the time of the last rep.
- **Setup isn't counted.** Start detection when your set screen appears; walking to the weights and lifting them into position aren't counted as reps.
- **`WorkoutType(name:)`** accepts any reasonable spelling.

## [2.6.0] - 2026-09-17

### Added
- **Headless rep detection on Apple Watch.** Keep your own watch screen and receive SonarFit as a rep stream: set started, live count, set ended.
- **Runs in your workout session or its own.** SonarFit can count inside your app's existing `HKWorkoutSession`, so heart rate, energy and the Fitness save stay yours, or it can manage the session itself.
- **Live set events on the phone.** `observeHeadlessDetection` on iOS and `headlessEvents` in the Flutter plugin mirror the watch's set on the phone.
- **Rep goals.** Start a set with a fixed target, a range, or open-ended counting until the lifter stops.
- **On-wrist count.** The watch shows and buzzes each rep the moment it completes.

## [2.5.2] - 2026-08-03

- Stability improvements.

## [2.5.1] - 2026-07-28

### Added
- **Offline-first licensing.** The SDK initialises and runs fully offline, with no network call at startup. Your API key carries a licence that is verified on-device and renews silently when a connection is available.

## [2.4.2] - 2026-07-19

- Improvements to rep counting on Apple Watch and AirPods.

## [2.4.1] - 2026-07-07

### Added
- **Shoulder Press and Bicep Curl** (Apple Watch), matching the native SDK.
  `WorkoutType` now accepts `'squat' | 'deadlift' | 'benchpress' | 'shoulder_press' | 'bicep_curl'`.

## [2.3.0] - 2026-06-26

### Added
- Apple Watch rep detection for shoulder press, bicep curl, and deadlift.
- `WorkoutType` metadata: muscle groups, supported devices, and exercise-category filtering.
- On-watch set-review sheet (confirm, adjust reps, or discard a set) with an auto-skip timer.
- End-set-early during a workout, from the watch or the phone.
- Per-rep verdict callbacks (`onUserVerdictResolved`, `onAnyVerdictResolved`).
- After a workout the watch returns to the clock face, and wakes to the ready screen when the user comes back to the app.

## [2.2.0] - 2026-05-06

- Improvements to rep counting on AirPods and Apple Watch.

## [2.1.3] - 2026-03-22

- Packaging improvements.

## [2.1.2] - 2026-03-22

### Breaking Changes
- Rename SDK module from `SonarFit` to `SonarFitKit` — update all import statements.
- Rename rep and set properties on workout models for clarity — update any references to affected fields.
- Update logging API to support granular log levels — replace previous log configuration calls with the new `LogLevel` API.

### Added
- `WatchStatusManager` to monitor and respond to Apple Watch app state changes.
- `resendWatchConfig` method to re-push configuration to the Watch when connectivity is lost.
- Communicating-state UI indicator when the SDK is syncing with the Watch.
- Watch handshake to verify connection before workout operations.
- Device availability checks when starting or resuming a workout.
- Headphone status delegate to receive AirPods connectivity updates.
- `skipRestWithCountdown` method as a timed variant of `skipRest`.

## [2.1.1] - 2026-03-22

### Breaking Changes
- Rename SDK module from `SonarFit` to `SonarFitKit` — update all import statements.
- Rename rep and set properties on workout models for clarity — update any property references at call sites.
- Replace logging API with new granular log level system — update any custom logging configuration.

### Added
- AirPods rep counting via headphone motion sensors.
- `WatchStatusManager` for observing Apple Watch app status.
- Headphone status delegate for monitoring AirPods availability during workouts.
- Device availability checks before workout start and resume.
- `skipRestWithCountdown` method to skip rest periods with a countdown.
- `resendWatchConfig` method to re-sync configuration with the paired Watch.
- Watch handshake flow to confirm communication before a workout begins.
- Communicating-state UI to surface Watch connectivity status to users.
- New color theme options for SDK UI components.

## [2.1.0] - 2026-03-22

### Breaking Changes
- Rename SDK module from `SonarFit` to `SonarFitKit` — update all imports and references.
- Rename rep and set properties on workout models for clarity — update any code accessing these fields directly.

### Added
- `WatchStatusManager` to expose Apple Watch connection and app status.
- Device availability checks before starting or resuming a workout.
- `skipRestWithCountdown` API for skipping rest periods with a countdown.
- Headphone status delegate for monitoring AirPods connectivity state.
- `resendWatchConfig` method to re-sync configuration with the paired Watch.
- Granular log level system with updated logging API for filtering SDK output.
- Communicating-state indicator in UI during Watch data sync.
