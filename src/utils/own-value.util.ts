/**
 * Looks a key up in a record by its own properties only, so names such as
 * `__proto__`, `constructor` or `toString` are not found on the prototype.
 *
 * @param {Record<string, T>} record - The lookup table.
 * @param {string} key - The key to look up.
 * @returns {T | undefined} The value, or `undefined` if the record has no such own key.
 */
export const ownValue = <T>(
  record: Record<string, T>,
  key: string,
): T | undefined =>
  Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
