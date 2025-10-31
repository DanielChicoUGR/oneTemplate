const RUNWAY_API_KEY = process.env.RUNWAY_API_KEY;

type RunwayResponse = {
	output?: { image?: string } | Array<{ image?: string }>;
	status?: string;
	id?: string;
};

export async function colorizeImageFromUrl(inputUrl: string): Promise<string> {
	if (!RUNWAY_API_KEY) throw new Error('RUNWAY_API_KEY is not set');
	const res = await fetch('https://api.runwayml.com/v1/tasks', {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${RUNWAY_API_KEY}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			// Model selection and params need to be set according to RunwayML API
			// Placeholder payload for image colorization with input URL
			model: 'image-to-image-colorize',
			input: { image: inputUrl },
		}),
	});
	if (!res.ok) throw new Error(`RunwayML request failed: ${res.status}`);
	const json = (await res.json()) as RunwayResponse;
	const taskId = json.id;
	if (!taskId) throw new Error('RunwayML task id missing');
	// Simple polling loop
	for (let i = 0; i < 40; i++) {
		await new Promise((r) => setTimeout(r, 1500));
		const st = await fetch(`https://api.runwayml.com/v1/tasks/${taskId}`, {
			headers: { Authorization: `Bearer ${RUNWAY_API_KEY}` },
		});
		if (!st.ok) continue;
		const sjson = (await st.json()) as RunwayResponse;
		if (sjson.status === 'succeeded') {
			const output = Array.isArray(sjson.output) ? sjson.output[0] : sjson.output;
			const url = output?.image;
			if (!url) throw new Error('RunwayML output image missing');
			return url;
		}
		if (sjson.status === 'failed') throw new Error('RunwayML task failed');
	}
	throw new Error('RunwayML task timeout');
}

