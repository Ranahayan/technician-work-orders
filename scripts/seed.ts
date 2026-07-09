import { randomUUID } from 'node:crypto';

import { PRIORITIES, STATUSES, type Priority, type Status } from '@/lib/constants';
import { replaceAll } from '@/lib/data';
import type { WorkOrder } from '@/lib/types';

/**
 * Seed the JSON store with representative sample work orders.
 *
 *   pnpm seed        # writes to data/work-orders.json
 *   WORK_ORDERS_FILE=/tmp/x.json pnpm seed   # or a custom store
 *
 * Idempotent: replaces the entire store each run (via the data module, so the
 * same atomic-write guarantees apply). `satisfies` validates every priority and
 * status against the domain enums at compile time.
 */

type SeedRow = {
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  createdDaysAgo: number;
  updatedDaysAgo: number; // <= createdDaysAgo, i.e. touched more recently
};

const curated = [
  {
    title: 'Replace HVAC filter on rooftop unit 4',
    description:
      'Airflow on the 3rd floor has dropped. Swap the clogged filter and log the differential pressure reading afterward.',
    priority: 'High',
    status: 'In Progress',
    createdDaysAgo: 9,
    updatedDaysAgo: 1,
  },
  {
    title: 'Inspect fire extinguishers on floor 2',
    description: 'Monthly inspection: verify pressure gauges are in the green and tags are current.',
    priority: 'Medium',
    status: 'Open',
    createdDaysAgo: 7,
    updatedDaysAgo: 7,
  },
  {
    title: 'Fix leaking faucet in the break room',
    description: 'Steady drip from the hot tap. Replaced the worn cartridge and tested — no further leaks.',
    priority: 'Low',
    status: 'Done',
    createdDaysAgo: 12,
    updatedDaysAgo: 3,
  },
  {
    title: 'Recalibrate thermostat in the server room',
    description: 'Reads 4°F higher than the reference thermometer. Recalibrate and confirm against the BMS.',
    priority: 'High',
    status: 'Open',
    createdDaysAgo: 2,
    updatedDaysAgo: 2,
  },
  {
    title: 'Lubricate loading dock door hinges',
    description: 'Overhead door on bay 2 is squealing and slow to raise. Lubricate hinges and rollers.',
    priority: 'Low',
    status: 'Open',
    createdDaysAgo: 5,
    updatedDaysAgo: 5,
  },
  {
    title: 'Replace fluorescent ballast in warehouse aisle 7',
    description: 'Two fixtures flickering. Ballast ordered; replacement in progress pending the delivery.',
    priority: 'Medium',
    status: 'In Progress',
    createdDaysAgo: 8,
    updatedDaysAgo: 2,
  },
  {
    title: 'Annual elevator safety inspection',
    description: 'Third-party inspection completed and certificate filed. No deficiencies found.',
    priority: 'High',
    status: 'Done',
    createdDaysAgo: 20,
    updatedDaysAgo: 6,
  },
  {
    title: 'Patch and repaint drywall in conference room B',
    description: 'Dent near the doorway from a cart. Patch, sand, and repaint to match the existing wall.',
    priority: 'Low',
    status: 'Open',
    createdDaysAgo: 1,
    updatedDaysAgo: 1,
  },
] satisfies readonly SeedRow[];

// Generate additional varied rows so the store exceeds 50 orders — enough to
// exercise pagination and the 10/20/50 page-size options. Deterministic (no
// randomness) so repeated seeds produce the same, reviewable dataset.
const VERBS = ['Inspect', 'Replace', 'Repair', 'Calibrate', 'Clean', 'Lubricate', 'Test', 'Service'];
const ASSETS = [
  'rooftop HVAC unit',
  'fire alarm panel',
  'loading dock door',
  'break room sink',
  'server room AC',
  'parking lot lighting',
  'elevator cab',
  'water heater',
  'exhaust fan',
  'security camera',
  'emergency exit sign',
  'sump pump',
  'air compressor',
  'backup generator',
];
const LOCATIONS = [
  'floor 1',
  'floor 2',
  'floor 3',
  'the basement',
  'the warehouse',
  'building B',
  'the annex',
  'bay 4',
];

const generated: SeedRow[] = Array.from({ length: 56 }, (_, i) => {
  const verb = VERBS[i % VERBS.length];
  const asset = ASSETS[(i * 3) % ASSETS.length];
  const location = LOCATIONS[(i * 5) % LOCATIONS.length];
  const priority: Priority = PRIORITIES[i % PRIORITIES.length];
  const status: Status = STATUSES[(i * 2) % STATUSES.length];
  const createdDaysAgo = 3 + (i % 45);
  return {
    title: `${verb} ${asset} on ${location} (#${i + 1})`,
    description: `${verb} the ${asset} on ${location}. Logged during the routine maintenance sweep.`,
    priority,
    status,
    createdDaysAgo,
    updatedDaysAgo: Math.max(0, createdDaysAgo - (i % 6)),
  };
});

const rows: readonly SeedRow[] = [...curated, ...generated];

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (n: number): string => new Date(Date.now() - n * DAY_MS).toISOString();

const orders: WorkOrder[] = rows.map((row) => ({
  id: randomUUID(),
  title: row.title,
  description: row.description,
  priority: row.priority,
  status: row.status,
  createdAt: daysAgo(row.createdDaysAgo),
  updatedAt: daysAgo(row.updatedDaysAgo),
}));

async function main(): Promise<void> {
  await replaceAll(orders);
  const target = process.env.WORK_ORDERS_FILE ?? 'data/work-orders.json';
  console.log(`Seeded ${orders.length} work orders → ${target}`);
}

main().catch((error: unknown) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
