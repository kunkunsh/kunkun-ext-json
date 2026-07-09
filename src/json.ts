/**
 * Pure JSON parsing and tree-flattening helpers shared by JSON commands.
 */
export type JsonValue =
	| string
	| number
	| boolean
	| null
	| readonly JsonValue[]
	| { readonly [key: string]: JsonValue };

export type JsonNode = {
	readonly path: string;
	readonly key: string;
	readonly type: string;
	readonly depth: number;
	readonly value: JsonValue;
	readonly preview: string;
};

function toJsonValue(value: unknown): JsonValue {
	if (
		value === null ||
		typeof value === "string" ||
		typeof value === "number" ||
		typeof value === "boolean"
	) {
		return value;
	}
	if (Array.isArray(value)) return value.map(toJsonValue);
	if (typeof value === "object" && value !== null) {
		return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, toJsonValue(nested)]));
	}
	throw new Error(`Unsupported JSON value: ${String(value)}`);
}

export function parseJson(text: string): JsonValue {
	return toJsonValue(JSON.parse(text));
}

export function formatJson(value: JsonValue, spaces = 2): string {
	return JSON.stringify(value, null, spaces);
}

export function minifyJson(value: JsonValue): string {
	return JSON.stringify(value);
}

export function describeJson(value: JsonValue): string {
	if (value === null) return "null";
	if (Array.isArray(value)) return `array (${value.length})`;
	if (typeof value === "object") return `object (${Object.keys(value).length})`;
	return typeof value;
}

export function previewJson(value: JsonValue): string {
	if (value === null) return "null";
	if (typeof value === "string") return value;
	if (typeof value === "number" || typeof value === "boolean") return String(value);
	if (Array.isArray(value)) return `[${value.length} items]`;
	return `{${Object.keys(value).length} keys}`;
}

function childPath(parent: string, key: string): string {
	if (parent === "$") {
		return Number.isInteger(Number(key)) ? `$[${key}]` : `$.${key}`;
	}
	return Number.isInteger(Number(key)) ? `${parent}[${key}]` : `${parent}.${key}`;
}

export function flattenJson(value: JsonValue, path = "$", key = "$", depth = 0): JsonNode[] {
	const node: JsonNode = {
		path,
		key,
		type: describeJson(value),
		depth,
		value,
		preview: previewJson(value),
	};

	if (Array.isArray(value)) {
		return [
			node,
			...value.flatMap((child, index) => flattenJson(child, childPath(path, String(index)), String(index), depth + 1)),
		];
	}
	if (typeof value === "object" && value !== null) {
		return [
			node,
			...Object.entries(value).flatMap(([childKey, child]) =>
				flattenJson(child, childPath(path, childKey), childKey, depth + 1),
			),
		];
	}
	return [node];
}
