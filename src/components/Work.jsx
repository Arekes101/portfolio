import { projects } from '../content.js';

export default function Work() {
  return (
    <section id="work" className="bg-ink px-5 py-24 text-paper md:px-12 md:py-32">
      <div className="mx-auto max-w-[92rem]">
        <h2 className="font-display text-5xl md:text-8xl">Work</h2>
        <ul className="mt-12 md:mt-16">
          {projects.map(({ name, summary, stack, href }) => (
            <li key={name} className="border-t border-paper/25 last:border-b">
              <a href={href} className="group grid gap-x-12 gap-y-4 py-8 transition-colors duration-200 hover:bg-brick md:grid-cols-[1.1fr_1fr] md:px-6 md:py-10">
                <h3 className="font-display text-3xl leading-tight md:text-5xl">{name}</h3>
                <div>
                  <p className="max-w-[58ch] text-lg leading-relaxed md:text-xl">{summary}</p>
                  <p className="mt-4 font-label text-sm leading-relaxed text-sand">{stack.join(', ')}</p>
                  <p className="mt-4 font-label text-sm underline underline-offset-4">View code<span className="sr-only"> for {name}</span></p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
