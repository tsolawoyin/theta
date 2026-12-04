/**
 * Serializes local Dexie writes and exposes a barrier so a sync flush can wait
 * for writes that were already enqueued before it.
 */
let tail: Promise<unknown> = Promise.resolve();

export function enqueueLocalWrite<T>(write: () => Promise<T>): Promise<T> {
  const result = tail.then(write, write);
  tail = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function waitForLocalWrites(): Promise<unknown> {
  return tail;
}
