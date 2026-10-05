import { Reveal } from "@/components/motion/Reveal";

/** Numbered "how it works" steps — real ordered list; describes the actual flow, never an outcome. */
export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <Reveal key={s.title} as="li" className="flex flex-col gap-2 border-t-2 border-line pt-5">
          <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="text-xl">{s.title}</h3>
          <p className="text-secondary">{s.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
