export type ConvoyRole = 'leader' | 'support' | 'driver';

export type ConvoyMember = {
  id: string;
  name: string;
  avatar?: string | null;
  membershipLevel?: string | null;
  clubRoles?: string[];
};

export type ConvoyEntry = {
  position: number;
  role: ConvoyRole;
  member: ConvoyMember;
};

export type TripConvoy = {
  tripId: string;
  trip: {
    id: string;
    title: string;
    status: string;
    organizerId?: string | null;
  };
  leader: ConvoyEntry | null;
  support: ConvoyEntry | null;
  drivers: ConvoyEntry[];
  lineup: ConvoyEntry[];
  myPosition: {
    role: ConvoyRole;
    position: number | null;
    label: string;
  } | null;
  totalMembers: number;
  version: string | null;
  updatedAt: string | null;
  canManage: boolean;
  supportCandidates?: ConvoyMember[];
};

export const moveDriver = (
  driverIds: string[],
  fromIndex: number,
  toIndex: number,
): string[] => {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= driverIds.length ||
    toIndex >= driverIds.length ||
    fromIndex === toIndex
  ) {
    return driverIds;
  }
  const next = [...driverIds];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
};

export const roleLabel = (role: ConvoyRole, position?: number | null): string => {
  if (role === 'leader') return 'Leader';
  if (role === 'support') return 'Support';
  return `Driver ${position ?? ''}`.trim();
};

export const isCurrentMember = (
  entry: ConvoyEntry | null | undefined,
  userId?: string | null,
): boolean => Boolean(userId && entry?.member?.id === userId);
