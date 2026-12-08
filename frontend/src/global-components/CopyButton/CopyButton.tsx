import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type CopyButtonProps = {
	text: string;
	label?: string;
	copiedLabel?: string;
	failedLabel?: string;
	ariaLabel?: string;
	className?: string;
	statusClassName?: string;
};

// The result is announced in a separate role="status" region, so the button stays usable for a retry. A repeated
// message gets a trailing no-break space, or VoiceOver would not announce the same text again.
export function CopyButton({
	text,
	label,
	copiedLabel,
	failedLabel,
	ariaLabel,
	className = 'btn btn-ghost btn-xs min-h-7 min-w-14 bg-base-200',
	statusClassName = 'text-xs text-[var(--color-slate)]',
}: CopyButtonProps) {
	const { t } = useTranslation();
	const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
	const [announcement, setAnnouncement] = useState('');
	const lastAnnouncement = useRef('');
	const timerRef = useRef<number | null>(null);

	useEffect(
		() => () => {
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		},
		[],
	);

	const idleText = label ?? t('copy.action');
	const doneText = copiedLabel ?? t('copy.copied');
	const errText = failedLabel ?? t('copy.failed');

	const handleCopy = async () => {
		if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		let nextState: 'copied' | 'failed' = 'copied';
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			nextState = 'failed';
		}
		setState(nextState);
		const base = nextState === 'copied' ? doneText : errText;
		const message = base === lastAnnouncement.current ? `${base}\u00A0` : base;
		lastAnnouncement.current = message;
		setAnnouncement(message);
		timerRef.current = window.setTimeout(() => {
			setState('idle');
			setAnnouncement('');
		}, 2000);
	};

	return (
		<span className="inline-flex items-center gap-2">
			<span role="status" className={statusClassName}>
				{announcement}
			</span>
			<button
				type="button"
				aria-label={ariaLabel}
				className={className}
				onClick={() => void handleCopy()}
			>
				{state === 'copied' ? doneText : state === 'failed' ? errText : idleText}
			</button>
		</span>
	);
}
