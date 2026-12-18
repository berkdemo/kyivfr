import { readFileSync } from "node:fs";
const now = new Date().toISOString();
const sample = JSON.parse(readFileSync("data/ukraine-pulse.json"));
global.fetch = async (url, opts) => {
	if (process.env.OFFLINE === "yes") return new Response(null, { status: 403 });
	const host = new URL(url).hostname;
	if (host === "t.me") {
		const c = url.split("/").at(-1);
		return new Response(
			'<div class="tgme_widget_message" data-post="' +
				c +
				'/1"><time datetime="' +
				now +
				'"></time><div class="tgme_widget_message_text">' +
				c +
				"</div></div>",
		);
	}
	if (host === "api.openai.com") {
		const prompt = JSON.parse(opts.body).messages[0].content[0].text;
		const content = prompt.includes("kpszsu")
			? {
					reports: [
						{
							region: "kyiv",
							alert_active: true,
							threat_level: "uav",
							summary_en: "Sample",
							summary_ua: "Приклад",
						},
					],
				}
			: {
					national_status: "normal",
					national_note_en: "Test",
					national_note_ua: "Тест",
				};
		return Response.json({
			choices: [{ message: { content: JSON.stringify(content) } }],
		});
	}
	if (host === "bank.gov.ua")
		return Response.json([
			{ cc: "USD", rate: 42 },
			{ cc: "EUR", rate: 49 },
		]);
	if (host === "api.privatbank.ua")
		return Response.json([
			{ ccy: "USD", buy: 42, sale: 43 },
			{ ccy: "EUR", buy: 48, sale: 49 },
		]);
	if (host === "test.example")
		return Response.json({ fuel_avg_uah: sample.fuel_avg_uah });
	throw Error("Unexpected mock URL");
};
