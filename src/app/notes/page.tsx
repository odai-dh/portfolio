import type { Metadata } from 'next';
import { getAllNotes } from '@/lib/notes';
import { NoteList } from '@/components/NoteList';
import { NotesTopBar } from '@/components/NotesChrome';

export const metadata: Metadata = {
  title: 'Notes | Odai Dahi',
  description: 'Short write-ups of problems I ran into while building, and how I solved them.',
  alternates: { canonical: 'https://www.odaidh.dev/notes' },
  openGraph: {
    type: 'website',
    url: 'https://www.odaidh.dev/notes',
    title: 'Notes | Odai Dahi',
    description: 'Short write-ups of problems I ran into while building, and how I solved them.',
  },
  twitter: { card: 'summary_large_image', title: 'Notes | Odai Dahi', creator: '@odaidh' },
};

export default function NotesPage() {
  const notes = getAllNotes();

  return (
    <>
      <NotesTopBar />
      <main className="mx-auto max-w-3xl px-4 py-14 md:px-6 md:py-20">
        <h1 className="font-headline text-4xl font-bold tracking-tight text-foreground md:text-5xl">Notes</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Short write-ups of problems I ran into while building, how I tracked them down, and what I changed.
        </p>

        {notes.length === 0 ? (
          <p className="mt-16 font-mono text-sm text-muted-foreground">First note coming soon.</p>
        ) : (
          <div className="mt-14">
            <NoteList notes={notes} />
          </div>
        )}
      </main>
    </>
  );
}
