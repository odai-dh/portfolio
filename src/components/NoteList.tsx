import Link from 'next/link';
import { formatNoteDate, type Note } from '@/lib/notes';
import { DraftBadge } from '@/components/NotesChrome';

// The note rows on /notes and in the homepage section. The heading level differs because the
// homepage section has its own h2 above the list.
export function NoteList({ notes, heading: Heading = 'h2' }: { notes: Note[]; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="divide-y divide-border/60 border-y border-border/60">
      {notes.map((note) => (
        <li key={note.slug}>
          <Link prefetch={false} href={`/notes/${note.slug}`} className="group block py-7">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
              <time dateTime={note.date}>{formatNoteDate(note.date)}</time>
              <span aria-hidden>·</span>
              <span>{note.readingMinutes} min read</span>
              {note.draft && <DraftBadge />}
            </div>
            <Heading className="mt-2 font-headline text-2xl font-bold text-foreground transition-colors group-hover:text-primary">
              {note.title}
            </Heading>
            <p className="mt-2 text-muted-foreground">{note.summary}</p>
            {note.tags.length > 0 && <p className="mt-3 font-mono text-xs text-primary">{note.tags.join(' · ')}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
