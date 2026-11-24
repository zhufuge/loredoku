import { HelpCircle } from 'lucide-react';

/** SPEC-F01: every explanation lives behind a circular question-mark icon that trails the label — no more `title` on the label itself and no more grey paragraphs floating under the fields. */
export function Hint({ text, className = 'ml-1' }: { text: string; className?: string }): JSX.Element {
  return (
    <span
      className={`${className} inline-flex shrink-0 items-center text-muted-foreground`}
      title={text}
      aria-label={text}
      role="img"
    >
      <HelpCircle className="h-3.5 w-3.5 cursor-help" />
    </span>
  );
}
