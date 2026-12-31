import { NativeEventEmitter, NativeModules } from 'react-native';

const { SonarFitSDKModule, SonarFitHeadlessEvents } = NativeModules;

export type WorkoutType = 'squat' | 'deadlift' | 'benchpress' | 'shoulder_press' | 'bicep_curl' | 'bent_over_row' | 'lateral_raise' | 'front_raise' | 'chest_fly';
export type DeviceType = 'none' | 'watch' | 'airpods';

export interface WorkoutConfig {
  /** Type of workout exercise */
  workoutType: WorkoutType;
  /** Number of sets to complete */
  sets: number;
  /** Target reps per set */
  reps: number;
  /** Rest time between sets in seconds (default: 60) */
  restTime?: number;
  /** Countdown before each set in seconds (default: 3) */
  countdownDuration?: number;
  /** Automatically start next set after countdown (default: true) */
  autoReLift?: boolean;
  /** Device type to use for motion tracking (default: 'none' for auto-detect) */
  deviceType?: DeviceType;
}

export interface WorkoutSet {
  /** Set number (1-indexed) */
  setNumber: number;
  /** Number of reps completed in this set */
  repsCompleted: number;
}

export interface WorkoutResult {
  /** Whether the workout was completed successfully */
  completed: boolean;
  /** Whether the workout was cancelled by user */
  cancelled?: boolean;
  /** Type of workout performed */
  workoutType?: WorkoutType;
  /** Device used for motion tracking */
  deviceType?: DeviceType;
  /** Workout start timestamp (Unix epoch) */
  startTime?: number;
  /** Workout end timestamp (Unix epoch) */
  endTime?: number;
  /** Total workout duration in seconds */
  totalDuration?: number;
  /** Percentage of target reps completed (0.0 to 1.0) */
  completionPercentage?: number;
  /** Target number of sets */
  targetSets?: number;
  /** Target reps per set */
  targetRepsPerSet?: number;
  /** Total reps completed across all sets */
  totalRepsCompleted?: number;
  /** Total target reps for the workout */
  totalTargetReps?: number;
  /** Array of completed sets with rep counts */
  sets?: WorkoutSet[];
  /**
   * What the lifter did, rep by rep: one entry per exercise (Apple Watch workouts only).
   * Each entry holds the sets described when the workout ended (`sets`) and every rep compared
   * across those sets (`repsAcrossSets`). Absent when there is no rep data.
   */
  exerciseData?: ExerciseData[];
}

/** One half of a rep (the lowering or the lifting). A measurement the watch could not take is absent. */
export interface RepPhaseData {
  durationSeconds?: number;
  distanceMetres?: number;
  averageSpeedMps?: number;
  peakSpeedMps?: number;
  /** When the peak speed came, as a fraction of the half's duration (0 start, 1 end) */
  peakSpeedTimeFraction?: number;
  /** Curl, raises and chest fly only */
  angularTravelDegrees?: number;
  /** Chest fly only */
  averageSpeedDegreesPerSecond?: number;
  /** Chest fly only */
  peakSpeedDegreesPerSecond?: number;
  /** Present (true) only when the recording ended before this half was seen to finish */
  cutShort?: boolean;
}

export interface RepData {
  /** 1-indexed within the set */
  repNumber: number;
  startSecondsIntoSet: number;
  eccentric?: RepPhaseData;
  concentric?: RepPhaseData;
  pauseAtTurnSeconds?: number;
  /** Absent on the last rep of a set */
  pauseAfterRepSeconds?: number;
}

export interface SetData {
  /** This set among the sets of its exercise in the workout (1-indexed) */
  setNumber: number;
  /** Which half a rep of this exercise starts with */
  firstPhase: 'eccentric' | 'concentric';
  repCount: number;
  /** Seconds from the previous set's last rep to this set's first; null for the first set */
  restBeforeSeconds: number | null;
  movingSeconds: number;
  pausedSeconds: number;
  /** Each measurement over the set's reps (first, last, mean, and the rep that stands out) */
  summary: Record<string, unknown>;
  reps: RepData[];
}

/** Every set of one exercise in a workout (schema `sonarfit.exercise/4`). */
export interface ExerciseData {
  schema: string;
  /** The exercise as the format names it, e.g. 'squat', 'row' */
  exercise: string;
  sets: SetData[];
  /** Rep 1 of every set side by side, then rep 2, …: values keyed 'set1', 'set2', … */
  repsAcrossSets: Array<Record<string, unknown>>;
}

/** Why a headless set ended. */
export type SetEndReason = 'stopped' | 'rhythm' | 'posture' | 'weights' | string;

/**
 * What the phone hears from a native Apple Watch app that counts reps headlessly
 * (its own watch screens, SonarFit as the rep stream). `setIndex` is 1-based within the workout.
 */
export type HeadlessEvent =
  | { type: 'workoutStarted' }
  | { type: 'setStarted'; exercise: string; targetReps: number; setIndex: number }
  /** Running count during a set: 1, 2, 3 … */
  | { type: 'rep'; count: number; setIndex: number }
  /** A rep's confidence as the set builds */
  | {
      type: 'repEvent';
      setIndex: number;
      kind: 'rep' | 'updated' | 'withdrawn' | 'restored';
      /** Seconds after the set started */
      at: number;
      confidence: number;
      /** Reps currently counted and not withdrawn */
      standing: number;
    }
  | {
      type: 'setEnded';
      setIndex: number;
      exercise: string;
      reps: number;
      targetReps: number;
      /** Seconds */
      duration: number;
      /** Unix epoch seconds */
      startedAt: number;
      endReason: SetEndReason;
      lastRepAt?: number;
      repRecords: Array<{ at: number; confidence: number }>;
    }
  | { type: 'setCancelled'; setIndex: number }
  | { type: 'workoutEnded'; setsCounted: number }
  /** The finished set rep by rep, and every set of its exercise so far. Follows `setEnded`, typically 2-3 s later. */
  | { type: 'setData'; setIndex: number; exercise: string; setData: SetData; exerciseData: ExerciseData }
  /** The whole workout's rep data, one entry per exercise. Follows `workoutEnded`. */
  | { type: 'workoutData'; workoutData: ExerciseData[] };

export interface HeadlessSubscription {
  remove(): void;
}

let headlessEmitter: NativeEventEmitter | null = null;

export class SonarFitSDK {
  /**
   * Initialize the SonarFit SDK with your API key
   * @param apiKey Your SonarFit API key
   * @returns Promise that resolves when initialization is complete
   * @throws Error if native module is not available or initialization fails
   *
   * @example
   * ```typescript
   * await SonarFitSDK.initialize('your-api-key-here');
   * ```
   */
  static async initialize(apiKey: string): Promise<void> {
    if (!SonarFitSDKModule) {
      throw new Error(
        'SonarFitSDK native module not found. Make sure you have installed the native dependencies.'
      );
    }

    try {
      await SonarFitSDKModule.initialize(apiKey);
    } catch (error: any) {
      throw new Error(`SonarFit initialization failed: ${error?.message || error}`);
    }
  }

  /**
   * Present the SonarFit workout UI modally
   * @param config Workout configuration
   * @returns Promise that resolves with workout result when workout completes or is cancelled
   * @throws Error if native module is not available or workout fails
   *
   * @example
   * ```typescript
   * const result = await SonarFitSDK.presentWorkout({
   *   workoutType: 'squat',
   *   sets: 3,
   *   reps: 10,
   *   restTime: 60
   * });
   *
   * if (result.completed) {
   *   console.log(`Completed ${result.totalRepsCompleted}/${result.totalTargetReps} reps`);
   * }
   * ```
   */
  static async presentWorkout(config: WorkoutConfig): Promise<WorkoutResult> {
    if (!SonarFitSDKModule) {
      throw new Error(
        'SonarFitSDK native module not found. Make sure you have installed the native dependencies.'
      );
    }

    try {
      const result = await SonarFitSDKModule.presentWorkout(config);
      return result;
    } catch (error: any) {
      throw new Error(`SonarFit workout failed: ${error?.message || error}`);
    }
  }

  /**
   * Listen to a headless Apple Watch workout from the phone: sets starting and ending, the
   * running count, and the rep data of each set and of the whole workout.
   * The watch app is a native watchOS target that calls `SonarFit.startRepDetection`.
   * Call `initialize` first. Events of a type this version does not know should be ignored.
   *
   * @example
   * ```typescript
   * const sub = SonarFitSDK.addHeadlessListener((e) => {
   *   if (e.type === 'rep') setCount(e.count);
   *   if (e.type === 'setData') sendToCoach(e.setData);
   * });
   * // later
   * sub.remove();
   * ```
   */
  static addHeadlessListener(listener: (event: HeadlessEvent) => void): HeadlessSubscription {
    if (!SonarFitHeadlessEvents) {
      throw new Error(
        'SonarFit headless events are not available. Make sure you have installed the native dependencies.'
      );
    }
    if (!headlessEmitter) {
      headlessEmitter = new NativeEventEmitter(SonarFitHeadlessEvents);
    }
    const sub = headlessEmitter.addListener('SonarFitHeadlessEvent', listener);
    return { remove: () => sub.remove() };
  }

  /**
   * Check if SonarFit SDK is available on this platform
   * @returns true if the native module is available, false otherwise
   */
  static isAvailable(): boolean {
    return SonarFitSDKModule != null;
  }
}

export default SonarFitSDK;
