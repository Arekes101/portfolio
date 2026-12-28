const LINKS = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export default function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between bg-ink px-5 font-label text-sm text-paper md:px-12">
      <a href="#top" className="font-display text-base">AKR</a>
      <nav aria-label="Main" className="flex gap-6 md:gap-10">
        {LINKS.map(({ label, href }) => (
          <a key={href} href={href} className="py-2 underline-offset-8 hover:underline">{label}</a>
        ))}
      </nav>
    </header>
  );
}
