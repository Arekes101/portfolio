import { profile, skills } from '../content.js';

export default function About() {
  return (
    <section id="about" className="bg-sand px-5 py-24 md:px-12 md:py-36">
      <div className="mx-auto grid max-w-[92rem] gap-14 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <div>
          <h2 className="font-display text-5xl md:text-8xl">About</h2>
          <p className="mt-8 max-w-[34ch] text-2xl leading-snug md:text-3xl">{profile.about}</p>
        </div>
        <div className="self-end">
          <h3 className="font-body text-2xl font-semibold">What I have worked with</h3>
          <dl className="mt-6">
            {skills.map(({ area, items }) => (
              <div key={area} className="border-t border-ink/40 py-4">
                <dt className="font-label text-sm text-brick">{area}</dt>
                <dd className="mt-1 text-lg md:text-xl">{items}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
