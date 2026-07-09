/**
 * Worker-view JSON inspector backed by clipboard reads and local tree search.
 */
import {
	Action,
	ActionPanel,
	Clipboard,
	Detail,
	Icon,
	List,
	showToast,
	Toast,
} from "@kunkunsh/sdk/raycast";
import { useCachedPromise } from "@kunkunsh/sdk/utils";
import { useMemo, useState } from "react";
import {
	flattenJson,
	formatJson,
	minifyJson,
	parseJson,
	type JsonNode,
	type JsonValue,
} from "./json";

type ParsedClipboardJson = {
	readonly root: JsonValue;
	readonly formatted: string;
	readonly minified: string;
	readonly nodes: readonly JsonNode[];
};

async function readClipboardJson(): Promise<ParsedClipboardJson> {
	const text = await Clipboard.readText();
	const root = parseJson(text);
	return {
		root,
		formatted: formatJson(root),
		minified: minifyJson(root),
		nodes: flattenJson(root),
	};
}

function nodeMarkdown(node: JsonNode): string {
	return [
		`# ${node.path}`,
		"",
		`**Type:** ${node.type}`,
		"",
		"```json",
		formatJson(node.value),
		"```",
	].join("\n");
}

function JsonNodeDetail({ node }: { readonly node: JsonNode }) {
	return (
		<Detail
			markdown={nodeMarkdown(node)}
			metadata={
				<Detail.Metadata>
					<Detail.Metadata.Label title="Path" text={node.path} />
					<Detail.Metadata.Label title="Type" text={node.type} />
					<Detail.Metadata.Label title="Depth" text={String(node.depth)} />
				</Detail.Metadata>
			}
			actions={
				<ActionPanel>
					<Action.CopyToClipboard title="Copy JSON Path" content={node.path} />
					<Action.CopyToClipboard title="Copy Value" content={formatJson(node.value)} />
					<Action.CopyToClipboard title="Copy Minified Value" content={minifyJson(node.value)} />
				</ActionPanel>
			}
		/>
	);
}

function matchesNode(node: JsonNode, query: string): boolean {
	const normalized = query.trim().toLowerCase();
	if (normalized.length === 0) return true;
	return [node.path, node.key, node.type, node.preview].some((part) => part.toLowerCase().includes(normalized));
}

export default function JsonInspectorCommand() {
	const [query, setQuery] = useState("");
	const { data, error, isLoading, revalidate } = useCachedPromise(readClipboardJson);
	const visibleNodes = useMemo(
		() => (data ? data.nodes.filter((node) => matchesNode(node, query)).slice(0, 250) : []),
		[data, query],
	);

	return (
		<List
			isLoading={isLoading}
			filtering={false}
			onSearchTextChange={setQuery}
			searchBarPlaceholder="Search paths, keys, types, and values"
		>
			{error && (
				<List.EmptyView
					title="Clipboard does not contain valid JSON"
					description={error.message}
					icon={Icon.ExclamationMark}
				/>
			)}
			{data && (
				<List.Section title="Document" subtitle={`${data.nodes.length} nodes`}>
					<List.Item
						title="Formatted JSON"
						subtitle="Copy the whole document"
						icon={Icon.CodeBlock}
						actions={
							<ActionPanel>
								<Action.CopyToClipboard title="Copy Formatted JSON" content={data.formatted} />
								<Action.CopyToClipboard title="Copy Minified JSON" content={data.minified} />
								<Action
									title="Reload from Clipboard"
									icon={Icon.ArrowClockwise}
									onAction={() => {
										revalidate();
										void showToast({ title: "Reading clipboard", style: Toast.Style.Animated });
									}}
								/>
							</ActionPanel>
						}
					/>
				</List.Section>
			)}
			{data && (
				<List.Section title="Nodes" subtitle={`showing ${visibleNodes.length}`}>
					{visibleNodes.map((node) => (
						<List.Item
							key={node.path}
							title={`${"  ".repeat(Math.min(node.depth, 6))}${node.key}`}
							subtitle={node.preview}
							icon={node.depth === 0 ? Icon.Document : Icon.Dot}
							accessories={[{ text: node.type }, { text: node.path }]}
							actions={
								<ActionPanel>
									<Action.Push title="Show Value" target={<JsonNodeDetail node={node} />} />
									<Action.CopyToClipboard title="Copy JSON Path" content={node.path} />
									<Action.CopyToClipboard title="Copy Value" content={formatJson(node.value)} />
									<Action.CopyToClipboard title="Copy Minified Value" content={minifyJson(node.value)} />
								</ActionPanel>
							}
						/>
					))}
				</List.Section>
			)}
		</List>
	);
}
