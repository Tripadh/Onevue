/**
 * OneVue Repeatable Record Management
 * Implements immutable stable IDs and array manipulation operations.
 */

import crypto from "crypto";

export function generateStableRecordId(prefix = "rec"): string {
  const randomPart = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  return `${prefix}_${randomPart}`;
}

export function isValidStableRecordId(id: unknown): id is string {
  if (typeof id !== "string") return false;
  return /^[a-z]{2,5}_[a-z0-9_-]{1,64}$/i.test(id) || /^[a-z0-9_-]{8,64}$/i.test(id);
}

export interface IdentifiableItem {
  id: string;
  [key: string]: unknown;
}

export function ensureItemIds<T extends { id?: string }>(items: T[], prefix = "rec"): (T & { id: string })[] {
  const seen = new Set<string>();
  return items.map((item) => {
    let id = item.id;
    if (!id || seen.has(id)) {
      id = generateStableRecordId(prefix);
    }
    seen.add(id);
    return {
      ...item,
      id,
    };
  });
}

export function updateItemInArray<T extends IdentifiableItem>(
  array: T[],
  id: string,
  updates: Partial<T>
): { updatedArray: T[]; found: boolean } {
  let found = false;
  const updatedArray = array.map((item) => {
    if (item.id === id) {
      found = true;
      return {
        ...item,
        ...updates,
        id, // Preserve immutable ID
      };
    }
    return item;
  });
  return { updatedArray, found };
}

export function deleteItemFromArray<T extends IdentifiableItem>(
  array: T[],
  id: string
): { updatedArray: T[]; deleted: boolean } {
  const initialLength = array.length;
  const updatedArray = array.filter((item) => item.id !== id);
  return {
    updatedArray,
    deleted: updatedArray.length < initialLength,
  };
}

export function reorderArrayByIds<T extends IdentifiableItem>(
  array: T[],
  orderedIds: string[]
): T[] {
  const itemMap = new Map<string, T>();
  array.forEach((item) => itemMap.set(item.id, item));

  const reordered: T[] = [];
  const addedIds = new Set<string>();

  for (const id of orderedIds) {
    const item = itemMap.get(id);
    if (item && !addedIds.has(id)) {
      reordered.push(item);
      addedIds.add(id);
    }
  }

  // Append any items that were not mentioned in orderedIds
  for (const item of array) {
    if (!addedIds.has(item.id)) {
      reordered.push(item);
    }
  }

  return reordered;
}

export function appendRepeatableRecord<T extends { id?: string }>(
  array: T[],
  item: T,
  prefix = "rec"
): { updatedList: (T & { id: string })[]; newItem: T & { id: string } } {
  const newItem = {
    ...item,
    id: item.id && isValidStableRecordId(item.id) ? item.id : generateStableRecordId(prefix),
  } as T & { id: string };
  return {
    updatedList: [...array, newItem] as (T & { id: string })[],
    newItem,
  };
}

export function resolveCollectionArray(root: any, path: string): any[] {
  const parts = path.split(".");
  let cur = root;
  for (const part of parts) {
    if (!cur) return [];
    cur = cur[part];
  }
  return Array.isArray(cur) ? cur : [];
}

export function setCollectionArray(root: any, path: string, array: any[]): void {
  const parts = path.split(".");
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!cur[part] || typeof cur[part] !== "object") {
      cur[part] = {};
    }
    cur = cur[part];
  }
  cur[parts[parts.length - 1]] = array;
}
