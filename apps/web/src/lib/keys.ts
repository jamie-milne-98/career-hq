export const newIdempotencyKey = (): string => crypto.randomUUID();

export const queryKeys = {
  today: ['today'] as const,
  jobs: (status: string) => ['jobs', status] as const,
  search: (q: string) => ['search', q] as const,
};
