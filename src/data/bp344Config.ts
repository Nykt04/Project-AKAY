/**
 * BP 344 (Batas Pambansa Blg. 344) Accessibility Threshold Configuration.
 *
 * Enforcement policy (approved Phase 1/2 baseline):
 * - Pass/fail enforcement uses the 1994/2009 Amended IRR (Appendix A) and
 *   DPWH NBCDO Memorandum Circular No. 03, s. 2025 (interim mandatory baseline
 *   while the 2024 Revised IRR Appendix awaits Official Gazette publication).
 * - Stricter 2024 Revised IRR targets are stored as advisory thresholds; any
 *   2024 value not yet verified against the official published PDF is marked
 *   `status: 'TODO'`.
 */

export type VerificationStatus = 'verified' | 'TODO';

export interface Bp344Threshold {
  /** Mandatory pass/fail limit under 1994/2009 Amended IRR + DPWH MC 03 s. 2025. */
  enforced: number;
  /** Advisory target under 2024 Revised IRR, or null when unverified in official text. */
  preferred2024: number | null;
  unit: string;
  codeSection: string;
  source: string;
  status: VerificationStatus;
  todoNote?: string;
}

export interface Bp344Config {
  readonly standardName: string;
  readonly rampMaxSlope: Bp344Threshold;
  readonly rampMinWidthM: Bp344Threshold;
  readonly rampMaxRunM: Bp344Threshold;
  readonly rampIntermediateLandingM: Bp344Threshold;
  readonly rampEndLandingM: Bp344Threshold;
  readonly walkwayMaxSlope: Bp344Threshold;
  readonly doorMinClearWidthM: Bp344Threshold;
  readonly corridorMinClearWidthM: Bp344Threshold;
  readonly turningCircleMinM: Bp344Threshold;
  readonly elevatorMinCarWidthM: Bp344Threshold;
  readonly elevatorMinCarDepthM: Bp344Threshold;
  readonly elevatorMinDoorWidthM: Bp344Threshold;
  readonly pwdParkingMinWidthM: Bp344Threshold;
  readonly pwdParkingMinLengthM: Bp344Threshold;
  readonly pwdParkingMaxDistanceM: Bp344Threshold;
  readonly thresholdMaxMm: Bp344Threshold;
  readonly stairMinTreadMm: Bp344Threshold;
  readonly stairMaxRiserMm: Bp344Threshold;
  readonly disallowedDoorTypes: readonly string[];
  readonly disallowedSurfaces: readonly string[];
}

const IRR_SOURCE = 'BP 344 Amended IRR (1994/2009) Appendix A; docs/research/bp344-compliance-matrix.md';
const DPWH_MC03_SOURCE = 'DPWH NBCDO MC No. 03, s. 2025 (dpwh.gov.ph) & BP 344 Amended IRR Appendix A';

export const BP344_CONFIG: Bp344Config = {
  standardName: 'BP 344 Amended IRR (1994/2009) + DPWH NBCDO MC No. 03 s. 2025 (with 2024 RIRR advisories)',
  rampMaxSlope: {
    enforced: 1 / 12,
    preferred2024: 1 / 20,
    unit: 'rise/run ratio',
    codeSection: 'Appendix A, E.1',
    source: DPWH_MC03_SOURCE,
    status: 'verified',
    todoNote: 'Confirm effective date of 1:20 mandate once 2024 RIRR Appendix is published in Official Gazette.',
  },
  rampMinWidthM: {
    enforced: 1.2,
    preferred2024: 1.2,
    unit: 'm',
    codeSection: 'Appendix A, E.1',
    source: IRR_SOURCE,
    status: 'verified',
  },
  rampMaxRunM: {
    enforced: 6.0,
    preferred2024: 10.5,
    unit: 'm',
    codeSection: 'Appendix A, E.1',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify 10.50 m max run in official published 2024 RIRR PDF.',
  },
  rampIntermediateLandingM: {
    enforced: 1.5,
    preferred2024: 1.8,
    unit: 'm',
    codeSection: 'Appendix A, E.1',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify 1.80 m intermediate landing in official published 2024 RIRR PDF.',
  },
  rampEndLandingM: {
    enforced: 1.8,
    preferred2024: 1.8,
    unit: 'm',
    codeSection: 'Appendix A, E.1',
    source: IRR_SOURCE,
    status: 'verified',
  },
  walkwayMaxSlope: {
    enforced: 1 / 20,
    preferred2024: 1 / 20,
    unit: 'rise/run ratio',
    codeSection: 'Appendix A, B.2',
    source: IRR_SOURCE,
    status: 'verified',
  },
  doorMinClearWidthM: {
    enforced: 0.8,
    preferred2024: 0.9,
    unit: 'm',
    codeSection: 'Appendix A, C.3',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify whether 0.90 m door opening becomes mandatory in published 2024 RIRR PDF.',
  },
  corridorMinClearWidthM: {
    enforced: 1.2,
    preferred2024: 1.5,
    unit: 'm',
    codeSection: 'Appendix A, D.1',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify whether 1.50 m corridor clear width becomes mandatory in published 2024 RIRR PDF.',
  },
  turningCircleMinM: {
    enforced: 1.5,
    preferred2024: 1.8,
    unit: 'm',
    codeSection: 'Appendix A, F.1',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify 1.80 m turning space requirement in published 2024 RIRR PDF.',
  },
  elevatorMinCarWidthM: {
    enforced: 1.1,
    preferred2024: 1.5,
    unit: 'm',
    codeSection: 'Appendix A, E.4',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify 1.50 m x 1.40 m elevator car size in published 2024 RIRR PDF.',
  },
  elevatorMinCarDepthM: {
    enforced: 1.4,
    preferred2024: 1.4,
    unit: 'm',
    codeSection: 'Appendix A, E.4',
    source: IRR_SOURCE,
    status: 'verified',
  },
  elevatorMinDoorWidthM: {
    enforced: 0.8,
    preferred2024: 0.9,
    unit: 'm',
    codeSection: 'Appendix A, E.4',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify 0.90 m elevator door opening in published 2024 RIRR PDF.',
  },
  pwdParkingMinWidthM: {
    enforced: 3.7,
    preferred2024: 4.0,
    unit: 'm',
    codeSection: 'Appendix A, B.3',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Verify 4.00 m parking width in published 2024 RIRR PDF.',
  },
  pwdParkingMinLengthM: {
    enforced: 5.0,
    preferred2024: 5.0,
    unit: 'm',
    codeSection: 'Appendix A, B.3',
    source: IRR_SOURCE,
    status: 'verified',
  },
  pwdParkingMaxDistanceM: {
    enforced: 30.0,
    preferred2024: 30.0,
    unit: 'm',
    codeSection: 'Appendix A, B.3',
    source: IRR_SOURCE,
    status: 'verified',
  },
  thresholdMaxMm: {
    enforced: 25,
    preferred2024: null,
    unit: 'mm',
    codeSection: 'Appendix A, C.2',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Threshold rise limit in 2024 RIRR not verified against official PDF.',
  },
  stairMinTreadMm: {
    enforced: 300,
    preferred2024: null,
    unit: 'mm',
    codeSection: 'Appendix A, E.3',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Stair tread/width updates in 2024 RIRR not verified against official PDF.',
  },
  stairMaxRiserMm: {
    enforced: 150,
    preferred2024: null,
    unit: 'mm',
    codeSection: 'Appendix A, E.3',
    source: IRR_SOURCE,
    status: 'TODO',
    todoNote: 'TODO: Stair riser updates in 2024 RIRR not verified against official PDF.',
  },
  disallowedDoorTypes: ['knob', 'revolving', 'turnstile'],
  disallowedSurfaces: ['gravel', 'cobblestone', 'uneven', 'carpet-thick', 'wet-slippery'],
};

export interface ComplianceIssue {
  code:
    | 'STAIRS'
    | 'SLOPE_EXCEEDS_BP344'
    | 'SLOPE_EXCEEDS_2024_ADVISORY'
    | 'RAMP_RUN_EXCEEDS_BP344'
    | 'CORRIDOR_NARROW'
    | 'CORRIDOR_BELOW_2024_ADVISORY'
    | 'DOOR_NARROW'
    | 'DOOR_BELOW_2024_ADVISORY'
    | 'DOOR_TYPE_BARRIER'
    | 'ELEVATOR_DOOR_NARROW'
    | 'ELEVATOR_DOOR_BELOW_2024_ADVISORY'
    | 'ELEVATOR_CAR_SMALL'
    | 'ELEVATOR_CAR_BELOW_2024_ADVISORY'
    | 'SURFACE_BARRIER'
    | 'THRESHOLD_HIGH'
    | 'MANUAL_INACCESSIBLE'
    | 'UNMEASURED_CUSTOM_EDGE';
  severity: 'violation' | 'advisory';
  codeSection: string;
  message: string;
}

export interface EdgeCompliance {
  readonly accessible: boolean;
  readonly violations: readonly ComplianceIssue[];
  readonly advisories: readonly ComplianceIssue[];
  readonly unmeasured: boolean;
}

export interface EdgeComplianceInput {
  hasStairs: boolean;
  slope: number | null;
  clearWidth: number | null;
  doorType: string;
  elevator: boolean;
  surface: string;
  doorWidthM?: number | null;
  thresholdMm?: number | null;
  rampRunM?: number | null;
  elevatorCarWidthM?: number | null;
  elevatorCarDepthM?: number | null;
  /** Used ONLY for reviewed custom/AI edges lacking physical measurements. Never overrides measured failures. */
  manualAccessible?: boolean;
}

const EPS = 1e-6;

/**
 * Purely derives BP 344 step-free accessibility from physical edge attributes
 * and `BP344_CONFIG`. Never relies on a hand-typed boolean when measurements exist.
 */
export function evaluateEdgeCompliance(
  edge: EdgeComplianceInput,
  config: Bp344Config = BP344_CONFIG,
): EdgeCompliance {
  const violations: ComplianceIssue[] = [];
  const advisories: ComplianceIssue[] = [];

  if (edge.hasStairs) {
    violations.push({
      code: 'STAIRS',
      severity: 'violation',
      codeSection: 'Appendix A, E.3',
      message: 'Includes stairs (not step-free).',
    });
  }

  if (config.disallowedDoorTypes.includes(edge.doorType)) {
    violations.push({
      code: 'DOOR_TYPE_BARRIER',
      severity: 'violation',
      codeSection: 'Appendix A, C.4',
      message: `Door type "${edge.doorType}" is not operable/passable under BP 344.`,
    });
  }

  if (config.disallowedSurfaces.includes(edge.surface)) {
    violations.push({
      code: 'SURFACE_BARRIER',
      severity: 'violation',
      codeSection: 'Appendix A, D.1 & D.3',
      message: `Surface "${edge.surface}" is not firm, level, and slip-resistant.`,
    });
  }

  const hasMeasurements =
    edge.slope !== null ||
    edge.clearWidth !== null ||
    (edge.doorWidthM !== undefined && edge.doorWidthM !== null) ||
    (edge.thresholdMm !== undefined && edge.thresholdMm !== null) ||
    (edge.rampRunM !== undefined && edge.rampRunM !== null) ||
    (edge.elevatorCarWidthM !== undefined && edge.elevatorCarWidthM !== null) ||
    (edge.elevatorCarDepthM !== undefined && edge.elevatorCarDepthM !== null);

  if (edge.slope !== null && Number.isFinite(edge.slope)) {
    if (edge.slope > config.rampMaxSlope.enforced + EPS) {
      violations.push({
        code: 'SLOPE_EXCEEDS_BP344',
        severity: 'violation',
        codeSection: config.rampMaxSlope.codeSection,
        message: `Slope ${(edge.slope * 100).toFixed(1)}% exceeds BP 344 max 1:12 (8.33%).`,
      });
    } else if (
      config.rampMaxSlope.preferred2024 !== null &&
      edge.slope > config.rampMaxSlope.preferred2024 + EPS
    ) {
      advisories.push({
        code: 'SLOPE_EXCEEDS_2024_ADVISORY',
        severity: 'advisory',
        codeSection: config.rampMaxSlope.codeSection,
        message: `Slope ${(edge.slope * 100).toFixed(1)}% meets 1:12 interim baseline but exceeds 2024 RIRR 1:20 (5.0%) advisory.`,
      });
    }
  }

  if (edge.rampRunM !== undefined && edge.rampRunM !== null && Number.isFinite(edge.rampRunM)) {
    if (edge.rampRunM > config.rampMaxRunM.enforced + EPS) {
      violations.push({
        code: 'RAMP_RUN_EXCEEDS_BP344',
        severity: 'violation',
        codeSection: config.rampMaxRunM.codeSection,
        message: `Ramp run ${edge.rampRunM} m exceeds BP 344 max ${config.rampMaxRunM.enforced} m without intermediate landing.`,
      });
    }
  }

  // Door width check: explicit `doorWidthM`, or `clearWidth` when edge represents a doorway opening.
  const effectiveDoorWidth =
    edge.doorWidthM !== undefined && edge.doorWidthM !== null
      ? edge.doorWidthM
      : !edge.elevator && edge.doorType !== 'none'
        ? edge.clearWidth
        : null;

  if (effectiveDoorWidth !== null && Number.isFinite(effectiveDoorWidth)) {
    if (effectiveDoorWidth < config.doorMinClearWidthM.enforced - EPS) {
      violations.push({
        code: 'DOOR_NARROW',
        severity: 'violation',
        codeSection: config.doorMinClearWidthM.codeSection,
        message: `Door clear width ${effectiveDoorWidth.toFixed(2)} m is below BP 344 min ${config.doorMinClearWidthM.enforced.toFixed(2)} m.`,
      });
    } else if (
      config.doorMinClearWidthM.preferred2024 !== null &&
      effectiveDoorWidth < config.doorMinClearWidthM.preferred2024 - EPS
    ) {
      advisories.push({
        code: 'DOOR_BELOW_2024_ADVISORY',
        severity: 'advisory',
        codeSection: config.doorMinClearWidthM.codeSection,
        message: `Door width ${effectiveDoorWidth.toFixed(2)} m meets 0.80 m baseline but is below 2024 RIRR ${config.doorMinClearWidthM.preferred2024.toFixed(2)} m advisory.`,
      });
    }
  }

  // Corridor/ramp clear width check (applies when not an elevator and not solely a doorway opening).
  const checkCorridorWidth =
    !edge.elevator &&
    edge.clearWidth !== null &&
    Number.isFinite(edge.clearWidth) &&
    (edge.doorType === 'none' || (edge.doorWidthM !== undefined && edge.doorWidthM !== null));

  if (checkCorridorWidth && edge.clearWidth !== null) {
    const minW = edge.slope && edge.slope > EPS ? config.rampMinWidthM : config.corridorMinClearWidthM;
    if (edge.clearWidth < minW.enforced - EPS) {
      violations.push({
        code: 'CORRIDOR_NARROW',
        severity: 'violation',
        codeSection: minW.codeSection,
        message: `Clear width ${edge.clearWidth.toFixed(2)} m is below BP 344 min ${minW.enforced.toFixed(2)} m.`,
      });
    } else if (minW.preferred2024 !== null && edge.clearWidth < minW.preferred2024 - EPS) {
      advisories.push({
        code: 'CORRIDOR_BELOW_2024_ADVISORY',
        severity: 'advisory',
        codeSection: minW.codeSection,
        message: `Clear width ${edge.clearWidth.toFixed(2)} m meets ${minW.enforced.toFixed(2)} m baseline but is below 2024 RIRR ${minW.preferred2024.toFixed(2)} m advisory.`,
      });
    }
  }

  // Elevator door and car checks.
  if (edge.elevator) {
    const liftDoor = edge.doorWidthM ?? edge.clearWidth;
    if (liftDoor !== null && liftDoor !== undefined && Number.isFinite(liftDoor)) {
      if (liftDoor < config.elevatorMinDoorWidthM.enforced - EPS) {
        violations.push({
          code: 'ELEVATOR_DOOR_NARROW',
          severity: 'violation',
          codeSection: config.elevatorMinDoorWidthM.codeSection,
          message: `Elevator door ${liftDoor.toFixed(2)} m is below BP 344 min ${config.elevatorMinDoorWidthM.enforced.toFixed(2)} m.`,
        });
      } else if (
        config.elevatorMinDoorWidthM.preferred2024 !== null &&
        liftDoor < config.elevatorMinDoorWidthM.preferred2024 - EPS
      ) {
        advisories.push({
          code: 'ELEVATOR_DOOR_BELOW_2024_ADVISORY',
          severity: 'advisory',
          codeSection: config.elevatorMinDoorWidthM.codeSection,
          message: `Elevator door ${liftDoor.toFixed(2)} m meets 0.80 m baseline but is below 2024 RIRR ${config.elevatorMinDoorWidthM.preferred2024.toFixed(2)} m advisory.`,
        });
      }
    }
    if (
      edge.elevatorCarWidthM != null &&
      edge.elevatorCarDepthM != null &&
      Number.isFinite(edge.elevatorCarWidthM) &&
      Number.isFinite(edge.elevatorCarDepthM)
    ) {
      if (
        edge.elevatorCarWidthM < config.elevatorMinCarWidthM.enforced - EPS ||
        edge.elevatorCarDepthM < config.elevatorMinCarDepthM.enforced - EPS
      ) {
        violations.push({
          code: 'ELEVATOR_CAR_SMALL',
          severity: 'violation',
          codeSection: config.elevatorMinCarWidthM.codeSection,
          message: `Elevator car ${edge.elevatorCarWidthM.toFixed(2)}x${edge.elevatorCarDepthM.toFixed(2)} m is below BP 344 min ${config.elevatorMinCarWidthM.enforced.toFixed(2)}x${config.elevatorMinCarDepthM.enforced.toFixed(2)} m.`,
        });
      } else if (
        config.elevatorMinCarWidthM.preferred2024 !== null &&
        edge.elevatorCarWidthM < config.elevatorMinCarWidthM.preferred2024 - EPS
      ) {
        advisories.push({
          code: 'ELEVATOR_CAR_BELOW_2024_ADVISORY',
          severity: 'advisory',
          codeSection: config.elevatorMinCarWidthM.codeSection,
          message: `Elevator car meets 1.10x1.40 m baseline but is below 2024 RIRR ${config.elevatorMinCarWidthM.preferred2024.toFixed(2)}x1.40 m advisory.`,
        });
      }
    }
  }

  if (edge.thresholdMm !== undefined && edge.thresholdMm !== null && Number.isFinite(edge.thresholdMm)) {
    if (edge.thresholdMm > config.thresholdMaxMm.enforced + EPS) {
      violations.push({
        code: 'THRESHOLD_HIGH',
        severity: 'violation',
        codeSection: config.thresholdMaxMm.codeSection,
        message: `Threshold rise ${edge.thresholdMm} mm exceeds BP 344 max ${config.thresholdMaxMm.enforced} mm.`,
      });
    }
  }

  // Unmeasured custom/AI edge policy (approved Phase 2 decision A2):
  // Honor manualAccessible=true with an advisory warning; fail closed if false or omitted.
  const unmeasured = !hasMeasurements && !edge.hasStairs;
  if (unmeasured && violations.length === 0) {
    if (edge.manualAccessible === true) {
      advisories.push({
        code: 'UNMEASURED_CUSTOM_EDGE',
        severity: 'advisory',
        codeSection: 'Custom Floor Plan Review',
        message: 'Unmeasured edge: relying on manual staff accessibility confirmation.',
      });
    } else {
      violations.push({
        code: 'MANUAL_INACCESSIBLE',
        severity: 'violation',
        codeSection: 'Custom Floor Plan Review',
        message:
          edge.manualAccessible === false
            ? 'Manually marked as not step-free.'
            : 'Missing physical BP 344 measurements and manual accessibility confirmation.',
      });
    }
  } else if (edge.manualAccessible === false && violations.length === 0) {
    // Allow staff to mark an otherwise compliant measured corridor inaccessible (e.g. obstacle).
    violations.push({
      code: 'MANUAL_INACCESSIBLE',
      severity: 'violation',
      codeSection: 'Staff Override',
      message: 'Manually marked as not step-free.',
    });
  }

  return {
    accessible: violations.length === 0,
    violations,
    advisories,
    unmeasured,
  };
}
