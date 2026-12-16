// Coalesce concurrent reads only. Never retain a fulfilled result or share across accounts.
export function pendingRead<T>() {
  const requests = new Map<string, Promise<T>>();
  return (key: string, read: () => PromiseLike<T>) => {
    const current = requests.get(key);
    if (current) return current;
    const request = Promise.resolve()
      .then(read)
      .finally(() => requests.delete(key));
    requests.set(key, request);
    return request;
  };
}
