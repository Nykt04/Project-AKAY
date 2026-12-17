export {
  BP344_CONFIG,
  evaluateEdgeCompliance,
  type Bp344Config,
  type Bp344Threshold,
  type ComplianceIssue,
  type EdgeCompliance,
  type EdgeComplianceInput,
  type VerificationStatus,
} from './bp344Config';

export {
  DOOR_TYPES,
  NODE_TYPES,
  SURFACE_TYPES,
  createGraph,
  resolveEdge,
  type DoorType,
  type Edge,
  type EdgeInput,
  type FacilityGraph,
  type FacilityGraphInput,
  type FloorMeta,
  type Node,
  type NodeType,
  type SurfaceType,
} from './types';

export {
  adaptLegacyBuilding,
  adaptLegacyGraph,
  type LegacyBuildingLike,
  type LegacyFloorLike,
} from './legacyAdapter';
