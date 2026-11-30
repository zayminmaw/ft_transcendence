import type { HttpMethod } from '../constants/api-docs-catalog';

const METHOD_STYLE: Record<HttpMethod, string> = {
	GET: 'bg-sky-100 text-sky-900',
	POST: 'bg-emerald-100 text-emerald-900',
	PUT: 'bg-indigo-100 text-indigo-900',
	PATCH: 'bg-amber-100 text-amber-900',
	DELETE: 'bg-rose-100 text-rose-900',
};

export function ApiMethodBadge({
	method,
	size = 'sm',
}: {
	method: HttpMethod;
	size?: 'xs' | 'sm';
}) {
	const sizing = size === 'xs' ? 'w-14 px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-xs';
	return (
		<span
			dir="ltr"
			className={`shrink-0 rounded-md text-center font-mono font-semibold ${sizing} ${METHOD_STYLE[method]}`}
		>
			{method}
		</span>
	);
}
