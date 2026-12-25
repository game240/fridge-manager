export const ZONES = ['FRIDGE', 'FREEZER'] as const;
export const STATUSES = ['STORED', 'CONSUMED', 'DISCARDED'] as const;
export type Zone = (typeof ZONES)[number];
export type ItemStatus = (typeof STATUSES)[number];

