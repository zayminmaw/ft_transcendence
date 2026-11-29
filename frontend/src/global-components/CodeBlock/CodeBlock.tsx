import { CopyButton } from '../CopyButton/CopyButton';

export type CodeBlockProps = {
	code: string;
	label?: string;
	copyable?: boolean;
	copyLabel?: string;
	copiedLabel?: string;
	copyAriaLabel?: string;
	inline?: boolean;
	maxHeightClassName?: string;
};

// Reusable Graphite code panel matching DESIGN.md (#27272a, 16px radius, LTR monospace).
export function CodeBlock({
	code,
	label,
	copyable = true,
	copyLabel,
	copiedLabel,
	copyAriaLabel,
	inline = false,
	maxHeightClassName = '',
}: CodeBlockProps) {
	if (inline) {
		return (
			<div className="flex flex-col gap-1.5">
				{label && <p className="text-xs font-medium text-[var(--color-slate)]">{label}</p>}
				<div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--color-graphite)] p-3.5 text-white">
					<code
						dir="ltr"
						className="min-w-0 flex-1 break-all font-mono text-xs select-all"
					>
						{code}
					</code>
					{copyable && (
						<CopyButton
							text={code}
							label={copyLabel}
							copiedLabel={copiedLabel}
							ariaLabel={copyAriaLabel}
							className="btn btn-sm min-h-8 min-w-16 border-0 bg-white text-[var(--color-ink)] hover:bg-base-200"
							statusClassName="text-xs text-white/80"
						/>
					)}
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-2">
			{(label || copyable) && (
				<div className="flex flex-wrap items-center justify-between gap-2">
					{label ? (
						<p className="text-xs font-semibold tracking-wide text-[var(--color-slate)] uppercase">
							{label}
						</p>
					) : (
						<span />
					)}
					{copyable && (
						<CopyButton
							text={code}
							label={copyLabel}
							copiedLabel={copiedLabel}
							ariaLabel={copyAriaLabel}
						/>
					)}
				</div>
			)}
			<pre
				dir="ltr"
				tabIndex={0}
				className={`overflow-auto rounded-2xl bg-[var(--color-graphite)] p-4 font-mono text-xs leading-relaxed text-white ${maxHeightClassName}`}
			>
				<code>{code}</code>
			</pre>
		</div>
	);
}
