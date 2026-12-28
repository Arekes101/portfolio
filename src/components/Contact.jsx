import { profile } from '../content.js';

export default function Contact() {
  return (
    <footer id="contact" className="bg-brick px-5 pt-24 pb-10 text-paper md:px-12 md:pt-32">
      <div className="mx-auto max-w-[92rem]">
        <h2 className="font-display text-[15vw] leading-none md:text-[10vw]">Let&rsquo;s talk</h2>
        <ul className="mt-10 flex flex-wrap gap-4">
          {profile.links.map(({ label, href }) => (
            <li key={label}>
              <a href={href} className="inline-block bg-paper px-8 py-4 font-label text-lg text-ink transition-colors duration-200 hover:bg-ink hover:text-paper">{label}</a>
            </li>
          ))}
        </ul>
        <p className="mt-24 font-label text-sm">{profile.name}</p>
      </div>
    </footer>
  );
}
