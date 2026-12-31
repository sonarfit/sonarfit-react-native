# sonarfit-react-native

React Native integration for SonarFit SDK - automatic rep counting from motion sensors for iOS

## Features

- Automatic rep counting from motion sensors — Squats & Deadlifts on AirPods; Squats, Deadlifts, Bench Press, Shoulder Press, Bicep Curls, Bent-Over Rows, Lateral Raises, Front Raises & Chest Flies on Apple Watch
- Real-time workout tracking
- Rep data on Apple Watch: every set described rep by rep (duration, distance and speed of the lowering and the lifting, pauses), as plain objects ready for a coach, human or AI
- Support for Apple Watch and AirPods motion sensors
- Native iOS integration with React Native bridge
- TypeScript support


## Installation

```bash
npm install sonarfit-react-native
```

### iOS Setup

1. Install CocoaPods dependencies:
```bash
cd ios && pod install
```

2. The SonarFit SDK requires iOS 17.0 or higher. Make sure your `Podfile` has:
```ruby
platform :ios, '17.0'
```

3. Add required permissions to your `Info.plist`:
```xml
<key>NSMotionUsageDescription</key>
<string>This app uses motion sensors to track your workout reps and provide real-time feedback</string>
```

4. Enable HealthKit capability:
   - Select your iOS app target in Xcode
   - Go to **Signing & Capabilities**
   - Click **+ Capability**
   - Add **HealthKit**
   - Enable **Background Delivery** under HealthKit

5. Add Background Modes to your `Info.plist`:
```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
    <string>processing</string>
</array>
```

## Usage

### Initialize the SDK

```typescript
import SonarFitSDK from 'sonarfit-react-native';

// Initialize with your API key when your app starts
useEffect(() => {
  const initSDK = async () => {
    try {
      await SonarFitSDK.initialize('your-api-key-here');
      console.log('SonarFit SDK initialized');
    } catch (error) {
      console.error('Failed to initialize SonarFit SDK:', error);
    }
  };

  initSDK();
}, []);
```

### Start a Workout

```typescript
import SonarFitSDK, { WorkoutConfig } from 'sonarfit-react-native';

const startWorkout = async () => {
  const config: WorkoutConfig = {
    workoutType: 'squat',      // squat, deadlift (AirPods or Watch); benchpress, shoulder_press, bicep_curl, bent_over_row, lateral_raise, front_raise, chest_fly (Apple Watch only)
    sets: 3,
    reps: 10,
    restTime: 60,              // seconds (default: 60)
    countdownDuration: 3,      // seconds (default: 3)
    autoReLift: true,          // default: true
    deviceType: 'airpods',     // 'watch' | 'airpods'
  };

  try {
    const result = await SonarFitSDK.presentWorkout(config);

    if (result.completed) {
      console.log(`Completed ${result.totalRepsCompleted}/${result.totalTargetReps} reps`);
      console.log(`Duration: ${result.totalDuration}s`);
      console.log(`Sets:`, result.sets);
    } else if (result.cancelled) {
      console.log('Workout cancelled');
    }
  } catch (error) {
    console.error('Workout error:', error);
  }
};
```

## Headless: your own Apple Watch screens

If your Apple Watch app draws its own workout screens and uses SonarFit only to count, the phone can listen to everything the watch does. The watch app is a native watchOS target (React Native does not run on watchOS) that links the [SonarFit Swift package](https://github.com/sonarfit/sonarfit-ios) and calls `SonarFit.startRepDetection`; see "Headless rep detection" in the [iOS integration guide](https://github.com/sonarfit/sonarfit-ios/blob/main/INTEGRATION.md).

```typescript
await SonarFitSDK.initialize('your-api-key');   // same key as the watch target

const sub = SonarFitSDK.addHeadlessListener((e) => {
  switch (e.type) {
    case 'setStarted':  /* e.exercise, e.targetReps, e.setIndex */ break;
    case 'rep':         /* e.count: the running count */ break;
    case 'setEnded':    /* e.reps: the confirmed count, e.endReason */ break;
    case 'setData':     /* e.setData: the set, rep by rep; e.exerciseData */ break;
    case 'workoutData': /* e.workoutData: one entry per exercise */ break;
  }
});

sub.remove();   // stop listening
```

Events: `workoutStarted`, `setStarted`, `rep`, `repEvent`, `setEnded`, `setCancelled`, `setData`, `workoutEnded`, `workoutData` (type `HeadlessEvent`). `setData` follows `setEnded` by two or three seconds. Ignore event types you do not know: later versions may add more.

## API Reference

### `SonarFitSDK.initialize(apiKey: string): Promise<void>`

Initialize the SonarFit SDK with your API key.

**Parameters:**
- `apiKey`: Your SonarFit API key

### `SonarFitSDK.presentWorkout(config: WorkoutConfig): Promise<WorkoutResult>`

Present the SonarFit workout UI.

**Parameters:**
- `config`: Workout configuration

**Returns:**
- `Promise<WorkoutResult>`: Workout results when complete or cancelled

### Types

```typescript
interface WorkoutConfig {
  workoutType: 'squat' | 'deadlift' | 'benchpress' | 'shoulder_press' | 'bicep_curl' | 'bent_over_row' | 'lateral_raise' | 'front_raise' | 'chest_fly';
  sets: number;
  reps: number;
  restTime?: number;           // default: 60
  countdownDuration?: number;  // default: 3
  autoReLift?: boolean;        // default: true
  deviceType: 'watch' | 'airpods';
}

interface WorkoutResult {
  completed: boolean;
  cancelled?: boolean;
  workoutType?: string;
  deviceType?: string;
  startTime?: number;
  endTime?: number;
  totalDuration?: number;
  completionPercentage?: number;
  targetSets?: number;
  targetRepsPerSet?: number;
  totalRepsCompleted?: number;
  totalTargetReps?: number;
  sets?: Array<{
    setNumber: number;
    repsCompleted: number;
  }>;
  exerciseData?: ExerciseData[];   // Apple Watch workouts: see "Rep data" below
}
```

### Rep data

After an Apple Watch workout, `result.exerciseData` holds one entry per exercise: every set described rep by rep, and each rep compared across the sets. It is absent when there is no rep data (an AirPods workout, a cancelled workout).

```typescript
const result = await SonarFitSDK.presentWorkout(config);

for (const exercise of result.exerciseData ?? []) {
  for (const set of exercise.sets) {
    for (const rep of set.reps) {
      console.log(
        `set ${set.setNumber} rep ${rep.repNumber}:`,
        `lifted in ${rep.concentric?.durationSeconds}s at ${rep.concentric?.averageSpeedMps} m/s,`,
        `lowered in ${rep.eccentric?.durationSeconds}s`
      );
    }
  }
  await coach.send(JSON.stringify(exercise));   // the whole exercise, as JSON
}
```

| Field | Meaning |
|---|---|
| `eccentric` / `concentric` | The two halves of a rep: the weight coming back under control, and the lifter working against it. `firstPhase` on the set says which comes first (a squat lowers first, a deadlift lifts first). |
| `durationSeconds`, `distanceMetres` | How long the half took, and how far the wrist travelled vertically. |
| `averageSpeedMps`, `peakSpeedMps`, `peakSpeedTimeFraction` | Average and top speed, and when the top speed came (0 start, 1 end). |
| `angularTravelDegrees` | The angle the forearm swept (bicep curl, lateral raise, front raise, chest fly). |
| `pauseAtTurnSeconds`, `pauseAfterRepSeconds` | The pause between the two halves, and before the next rep. |
| `restBeforeSeconds` | From the previous set's last rep to this set's first; `null` for the first set. |
| `summary` | Each measurement over the set's reps: first rep, last rep, mean, fastest and slowest. |
| `repsAcrossSets` | Each rep number once, with every measurement keyed by set (`set1`, `set2`, …). |

Every number is a measurement of what the lifter did; SonarFit does not judge it. Reps done past the target are included. The `ExerciseData`, `SetData`, `RepData` and `RepPhaseData` types are exported; the full format (schema `sonarfit.exercise/4`) is in the [iOS integration guide](https://github.com/sonarfit/sonarfit-ios/blob/main/INTEGRATION.md). Requires SonarFit 3.0.0.

## Debugging

### SDK Logging

The underlying iOS SDK supports multiple log levels for debugging. To enable logging, add this to your native iOS code (in `AppDelegate.swift` or similar):

```swift
import SonarFitKit

// In application(_:didFinishLaunchingWithOptions:)
#if DEBUG
SonarFitSDK.logLevel = .debug  // See all logs during development
#else
SonarFitSDK.logLevel = .standard  // Only errors and warnings in production
#endif
```

Available log levels:
- `.none` - No logging
- `.minimal` - Only critical errors
- `.standard` - Errors and warnings (default)
- `.verbose` - Errors, warnings, and info messages
- `.debug` - All logs including motion processing and connectivity details

**Note:** Logging is controlled at the native iOS SDK level and cannot be changed from React Native JavaScript code.

## Requirements

- React Native >= 0.60
- iOS >= 17.0
- Xcode >= 16.0
- AirPods Pro/Max or Apple Watch (for motion tracking)

## Example

See the [example](./example) directory for a complete working example app.

## License

MIT

## Support

For issues and questions, please visit [GitHub Issues](https://github.com/sonarfit/sonarfit-react-native/issues)
