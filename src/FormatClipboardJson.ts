/**
 * No-view command that formats JSON from the clipboard and writes it back.
 */
import { Clipboard, showHUD, showToast, Toast } from "@kunkunsh/sdk";
import { formatJson, parseJson } from "./json";

export default async function formatClipboardJson(): Promise<void> {
	try {
		const text = await Clipboard.readText();
		const formatted = formatJson(parseJson(text));
		await Clipboard.copy(formatted);
		await showHUD("Formatted JSON copied to clipboard");
	} catch (error) {
		await showToast({
			style: Toast.Style.Failure,
			title: "Failed to format JSON",
			message: error instanceof Error ? error.message : String(error),
		});
	}
}
