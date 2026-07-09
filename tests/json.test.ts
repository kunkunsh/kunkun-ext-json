/**
 * Pure JSON helper tests for the inspector and clipboard formatter commands.
 */
import { describe, expect, test } from "bun:test";
import {
	flattenJson,
	formatJson,
	minifyJson,
	parseJson,
	previewJson,
} from "../src/json";

describe("json helpers", () => {
	test("parses, formats, and minifies JSON values", () => {
		const value = parseJson('{"name":"Kunkun","items":[1,true,null]}');
		expect(formatJson(value, 2)).toContain('\n  "items": [');
		expect(minifyJson(value)).toBe('{"name":"Kunkun","items":[1,true,null]}');
	});

	test("rejects non-JSON values that cannot be represented safely", () => {
		expect(() => parseJson("{\"missing\": undefined}")).toThrow();
	});

	test("flattens object and array paths for search rows", () => {
		const rows = flattenJson(parseJson('{"user":{"name":"Ada"},"tags":["ai"]}'));
		expect(rows.map((row) => row.path)).toEqual([
			"$",
			"$.user",
			"$.user.name",
			"$.tags",
			"$.tags[0]",
		]);
		expect(previewJson(["ai"])).toBe("[1 items]");
	});
});
