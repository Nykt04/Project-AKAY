import { performance } from 'node:perf_hooks';
import { loadSamplePlan, type SampleSlug } from '../src/data/samples/registry';
import { routeFinder } from '../src/routing/index';

interface BenchmarkScenario {
  slug: SampleSlug;
  label: string;
  from: string;
  to: string;
}

const SCENARIOS: readonly BenchmarkScenario[] = [
  { slug: 'civic', label: 'Civic Center: Main Entrance -> Library (1F->2F)', from: 'main-entrance', to: 'library' },
  { slug: 'civic', label: 'Civic Center: Main Entrance -> Function Hall 1 (1F->3F)', from: 'main-entrance', to: 'hall-1' },
  { slug: 'mall', label: 'Regional Mall: North Entrance -> Cinema 1 (1F->3F)', from: 'main-entrance-north', to: 'cinema-1-node' },
  { slug: 'mall', label: 'Regional Mall: Supermarket -> PWD Restroom (1F)', from: 'supermarket-node', to: 'pwd-toilet-west-0' },
  { slug: 'campus', label: 'Campus: PWD Parking -> B2 Computer Lab (1F->2F cross-bldg)', from: 'campus-pwd-parking', to: 'b2-computer-lab' },
  { slug: 'campus', label: 'Campus: B1 Registrar -> B1 Roof Garden (1F->4F)', from: 'b1-registrar', to: 'b1-roof-garden' },
];

function summarize(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  return { medianMs: Number(median.toFixed(4)), p95Ms: Number(p95.toFixed(4)) };
}

function measure(run: () => void, warmups = 5, runs = 30) {
  for (let i = 0; i < warmups; i++) run();
  return Array.from({ length: runs }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  });
}

async function main() {
  const results = [];

  for (const s of SCENARIOS) {
    const plan = await loadSamplePlan(s.slug);

    const shortestDijk = routeFinder(plan.graph, s.from, s.to, 'shortest', { algorithm: 'dijkstra' });
    const stepFreeDijk = routeFinder(plan.graph, s.from, s.to, 'step-free', { algorithm: 'dijkstra' });
    const stepFreeAstar = routeFinder(plan.graph, s.from, s.to, 'step-free', { algorithm: 'astar' });

    if (shortestDijk.status !== 'found' || stepFreeDijk.status !== 'found' || stepFreeAstar.status !== 'found') {
      throw new Error(`Unexpected route failure for scenario "${s.label}"`);
    }
    if (Math.abs((stepFreeDijk.distance ?? 0) - (stepFreeAstar.distance ?? 0)) > 1e-6) {
      throw new Error(`Dijkstra/A* distance mismatch on "${s.label}": ${stepFreeDijk.distance} vs ${stepFreeAstar.distance}`);
    }

    const dijkTimings = measure(() => {
      routeFinder(plan.graph, s.from, s.to, 'step-free', { algorithm: 'dijkstra' });
    });
    const astarTimings = measure(() => {
      routeFinder(plan.graph, s.from, s.to, 'step-free', { algorithm: 'astar' });
    });

    const detourM = Number(((stepFreeDijk.distance ?? 0) - (shortestDijk.distance ?? 0)).toFixed(2));
    const detourPct =
      shortestDijk.distance && shortestDijk.distance > 0
        ? Number(((detourM / shortestDijk.distance) * 100).toFixed(1))
        : 0;
    const expansionDeltaPct =
      stepFreeDijk.metrics.visitedNodes > 0
        ? Number(
            (
              ((stepFreeDijk.metrics.visitedNodes - stepFreeAstar.metrics.visitedNodes) /
                stepFreeDijk.metrics.visitedNodes) *
              100
            ).toFixed(1),
          )
        : 0;

    results.push({
      scenario: s.label,
      graphSize: { nodes: plan.graph.nodes.length, edges: plan.graph.edges.length },
      shortest: {
        distanceM: shortestDijk.distance,
        estimatedTimeSec: shortestDijk.estimatedTime,
        turns: shortestDijk.metrics.turnCount,
        steps: shortestDijk.steps.length,
      },
      stepFree: {
        distanceM: stepFreeDijk.distance,
        estimatedTimeSec: stepFreeDijk.estimatedTime,
        turns: stepFreeDijk.metrics.turnCount,
        steps: stepFreeDijk.steps.length,
        detourM,
        detourPct,
        avoidedFeatures: stepFreeDijk.avoidedFeatures,
      },
      dijkstraVsAstar: {
        distanceParity: true,
        dijkstraVisitedNodes: stepFreeDijk.metrics.visitedNodes,
        astarVisitedNodes: stepFreeAstar.metrics.visitedNodes,
        nodeReductionPct: expansionDeltaPct,
        dijkstraTiming: summarize(dijkTimings),
        astarTiming: summarize(astarTimings),
      },
    });
  }

  console.log(JSON.stringify({ generatedAt: new Date().toISOString(), node: process.version, runs: 30, warmups: 5, results }, null, 2));
}

await main();
