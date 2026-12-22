async function fetchLoboVersion(): Promise<string> {
	const response = await fetch('https://crates.io/api/v1/crates/lobo-ui', {
		headers: { 'User-Agent': 'lobo-landing-page (https://github.com/aglis-lab/lobo-landing-page)' },
		signal: AbortSignal.timeout(10_000),
	}).catch((cause) => {
		throw new Error('Could not reach crates.io to resolve the published lobo-ui version.', { cause });
	});
	if (!response.ok) {
		throw new Error(`Could not resolve the published lobo-ui version: crates.io returned HTTP ${response.status}.`);
	}
	const { crate } = await response.json();
	const version = crate?.max_stable_version;
	if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
		throw new Error('crates.io did not return a stable lobo-ui version.');
	}
	return version;
}

let version: Promise<string> | undefined;

export function getLoboVersion(): Promise<string> {
	return (version ??= fetchLoboVersion());
}
