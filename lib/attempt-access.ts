import { isGuestId } from "./test-data";

export function attemptOwners(user: { id: string } | null, guest: string | undefined) {
  const owners: { userId: string | null; guestSessionId?: string }[] = [];
  if (user) owners.push({ userId: user.id });
  if (isGuestId(guest)) owners.push({ userId: null, guestSessionId: guest });
  return owners;
}

export function ownsAttempt(
  attempt: { userId: string | null; guestSessionId: string | null },
  user: { id: string } | null,
  guest: string | undefined,
) {
  return attempt.userId !== null
    ? attempt.userId === user?.id
    : isGuestId(guest) && attempt.guestSessionId === guest;
}
