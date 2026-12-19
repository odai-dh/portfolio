import Link from 'next/link';
import { getAllNotes } from '@/lib/notes';
import { FadeIn } from './FadeIn';
import { NoteList } from './NoteList';
import { SectionWrapper } from './SectionWrapper';

const LATEST_COUNT = 3; // the rest live on /notes

export function NotesSection() {
  const notes = getAllNotes();

  return (
    <SectionWrapper id="notes">
      <FadeIn>
        <div className="mb-6 flex items-center gap-4">
          <h2 className="whitespace-nowrap font-headline text-3xl font-bold tracking-tight text-foreground">
            <span className="font-mono text-2xl text-primary">04.</span> Notes
          </h2>
          <div className="h-px w-full bg-border"></div>
        </div>
        <p className="mb-10 max-w-xl text-muted-foreground">
          Short write-ups of problems I ran into while building, how I tracked them down, and what I changed.
        </p>
        <NoteList notes={notes.slice(0, LATEST_COUNT)} heading="h3" />
        {notes.length > LATEST_COUNT && (
          <div className="mt-10 flex justify-center">
            <Link
              prefetch={false}
              href="/notes"
              className="rounded border border-primary px-6 py-3 font-mono text-sm text-primary transition-colors hover:bg-primary/10"
            >
              All notes ({notes.length})
            </Link>
          </div>
        )}
      </FadeIn>
    </SectionWrapper>
  );
}
