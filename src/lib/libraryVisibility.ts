const HIDDEN_LIBRARY_TILES_KEY = "product-studio-hidden-library-tiles";

type StringStorage = Pick<Storage, "getItem" | "setItem">;

export function getHiddenLibraryTileIds(storage: StringStorage): Set<string> {
  const value = storage.getItem(HIDDEN_LIBRARY_TILES_KEY);
  if (!value) return new Set();
  try {
    const ids: unknown = JSON.parse(value);
    return new Set(
      Array.isArray(ids)
        ? ids.filter((id): id is string => typeof id === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}

export function hideLibraryTile(
  id: string,
  storage: StringStorage,
): Set<string> {
  const ids = getHiddenLibraryTileIds(storage);
  ids.add(id);
  storage.setItem(HIDDEN_LIBRARY_TILES_KEY, JSON.stringify([...ids]));
  return ids;
}
