/**
 * OneVue Field Mapping Engine
 * Declarative, non-destructive path-based property transformation system.
 */

import { FieldMappingRule, MappingContext } from "./types";
import { isValidStableRecordId } from "../profile-architecture/repeatable";

export class FieldMappingEngine {
  /**
   * Applies an array of field mapping rules from source to target.
   */
  static apply<TSource = any, TTarget = any>(
    source: TSource,
    rules: FieldMappingRule[],
    context: MappingContext
  ): TTarget {
    const target: any = {};

    for (const rule of rules) {
      const rawValue = getNestedValue(source, rule.sourcePath);

      let finalValue: any;
      if (rawValue !== undefined && rawValue !== null) {
        finalValue = rule.transform ? rule.transform(rawValue, context) : rawValue;
      } else if (rule.defaultValue !== undefined) {
        finalValue = rule.defaultValue;
      } else {
        // Non-destructive: Preserve undefined for optional fields
        finalValue = undefined;
      }

      // Only set in target if value is not undefined (or if explicitly required)
      if (finalValue !== undefined) {
        setNestedValue(target, rule.targetPath, finalValue);
      }
    }

    return target as TTarget;
  }

  /**
   * Safely maps an array of repeatable items while strictly preserving immutable stable UUIDs.
   */
  static mapRepeatableArray<TIn extends { id?: string }, TOut extends { id: string }>(
    items: TIn[] | undefined,
    itemTransform: (item: TIn, index: number) => Omit<TOut, "id">,
    idPrefix = "rec"
  ): TOut[] {
    if (!Array.isArray(items)) return [];

    return items.map((item, index) => {
      const transformed = itemTransform(item, index);
      // Ensure immutable ID is preserved; never use array index as ID
      const stableId =
        item.id && isValidStableRecordId(item.id)
          ? item.id
          : `${idPrefix}_${Math.random().toString(36).substring(2, 10)}${Date.now().toString(36)}`;

      return {
        ...transformed,
        id: stableId,
      } as TOut;
    });
  }
}

/**
 * Traverses an object using dot-notation path. Returns undefined if path is missing.
 */
export function getNestedValue(obj: any, path: string): any {
  if (!obj || typeof obj !== "object") return undefined;
  if (!path) return obj;

  const parts = path.split(".");
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[part];
  }
  return cur;
}

/**
 * Sets a value on an object using dot-notation path, creating intermediate objects as needed.
 */
export function setNestedValue(obj: any, path: string, value: any): void {
  if (!obj || typeof obj !== "object" || !path) return;

  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!cur[part] || typeof cur[part] !== "object") {
      cur[part] = {};
    }
    cur = cur[part];
  }
  cur[parts[parts.length - 1]] = value;
}

/**
 * Standard transformation functions for declarative mapping rules.
 */
export const Transforms = {
  trim: (val: unknown): string | undefined => {
    if (typeof val !== "string") return undefined;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  },

  initials: (name: unknown): string => {
    if (typeof name !== "string") return "OV";
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "OV";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },

  dateRange: (item: any): string | undefined => {
    if (!item || typeof item !== "object") return undefined;
    const start = item.startDate || item.startYear;
    const end = item.endDate || item.endYear;
    const isCurrent = item.isCurrent || item.current;

    if (!start && !end) return undefined;
    if (start && isCurrent) return `${start} - Present`;
    if (start && end) return `${start} - ${end}`;
    if (start) return String(start);
    return undefined;
  },

  tags: (arr: unknown): string[] => {
    if (!Array.isArray(arr)) return [];
    return Array.from(new Set(arr.map(String).map((s) => s.trim()).filter(Boolean)));
  },

  urlOrUndefined: (url: unknown): string | undefined => {
    if (typeof url !== "string") return undefined;
    const trimmed = url.trim();
    return /^https?:\/\/.+/i.test(trimmed) ? trimmed : undefined;
  },
};

