import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Section = { title: string; body: string };

// Splits the rendered Markdown at its ### headings. This runs on the server on purpose: it used to
// happen in the browser, so the HTML said "No content available" to anything that doesn't run
// JavaScript, most AI crawlers included.
function splitIntoSections(html: string): Section[] {
  // With a capture group, split() returns [before the first heading, title, body, title, body, …]
  const [intro, ...parts] = html.split(/<h3[^>]*>([\s\S]*?)<\/h3>/);
  const sections: Section[] = intro.trim() ? [{ title: 'Project Details', body: intro }] : [];
  for (let i = 0; i < parts.length; i += 2) sections.push({ title: parts[i], body: parts[i + 1] });
  return sections;
}

export function ProjectContentCards({ contentHtml }: { contentHtml: string }) {
  const sections = splitIntoSections(contentHtml);

  if (sections.length === 0) {
    return <div className="text-muted-foreground">No content available</div>;
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {sections.map(({ title, body }) => (
        <Card key={title} className="overflow-hidden border border-border/50">
          <CardHeader className="bg-secondary/30 pb-3">
            <CardTitle className="text-xl text-primary">
              <h2 dangerouslySetInnerHTML={{ __html: title }} />
            </CardTitle>
          </CardHeader>
          {/* No typography plugin on this site, so the Markdown elements are styled here */}
          <CardContent className="pt-4 text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:opacity-80 [&_li]:py-1 [&_strong]:text-primary">
            <div dangerouslySetInnerHTML={{ __html: body }} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
