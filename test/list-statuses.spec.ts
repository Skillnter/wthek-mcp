import {
  STATUS_CLASS_FILTERS,
  STATUS_CLASS_MAP,
  listHttpStatuses,
} from "../src";

describe("*** Testing listHttpStatuses ***", () => {
  it("should list every registered code in ascending order by default", () => {
    const { count, statuses } = listHttpStatuses();
    const codes = statuses.map((s) => s.code);

    expect(count).toBe(statuses.length);
    expect(codes).toEqual([...codes].sort((a, b) => a - b));
    expect(codes).toEqual(expect.arrayContaining([100, 200, 301, 404, 503]));
    expect(statuses.find((s) => s.code === 404)).toEqual({
      className: "NotFoundError",
      code: 404,
      description: "Not Found",
      name: "NOT_FOUND",
    });
    expect(statuses.find((s) => s.code === 200)).toEqual({
      code: 200,
      description: "OK",
      name: "OK",
    });
  });

  it("should filter by status class", () => {
    for (const statusClass of STATUS_CLASS_FILTERS) {
      const first = Number(statusClass[0]);
      const { statuses } = listHttpStatuses({ statusClass });
      expect(statuses.length).toBeGreaterThan(0);
      expect(statuses.every((s) => Math.floor(s.code / 100) === first)).toBe(
        true,
      );
    }
  });

  it("should list only codes with an http-error-kit class when asked", () => {
    const { count, statuses } = listHttpStatuses({ withErrorClassOnly: true });

    expect(count).toBe(Object.keys(STATUS_CLASS_MAP).length);
    expect(
      statuses.every((s) => s.className === STATUS_CLASS_MAP[s.code]),
    ).toBe(true);
    expect(
      listHttpStatuses({ statusClass: "2xx", withErrorClassOnly: true }).count,
    ).toBe(0);
  });
});
