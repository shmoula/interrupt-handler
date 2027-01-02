import { expect, test } from "vitest";
import { mergeInput } from "../src/world";

test("a plug before a dial in the same step is kept, and a later plug wins", () => {
  expect(mergeInput({ walk: false, plug: 4 }, { walk: false, dial: true })).toEqual({ walk: false, plug: 4, dial: true });
  expect(mergeInput({ walk: false, plug: 4 }, { walk: false, plug: 5 }).plug).toBe(5);
});

test("a plug after a dial in the same step is dropped", () => {
  expect(mergeInput({ walk: false, dial: true }, { walk: false, plug: 5 }).plug).toBeUndefined();
});

test("walk and dial from either input count", () => {
  expect(mergeInput({ walk: true }, { walk: false, dial: true })).toMatchObject({ walk: true, dial: true });
});
