'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';

interface Suggestion { slug: string; title: string }

/**
 * Search box with typeahead.
 *
 * A plain GET form underneath: it works with JavaScript disabled and the
 * results page is linkable and shareable, which an overlay-only search is not.
 * The suggestion list is an enhancement layered on top.
 */
export default function SearchForm({
  locale,
  initialQuery,
  labels,
}: {
  locale: string;
  initialQuery: string;
  labels: { placeholder: string; submit: string };
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Debounced, and aborted on the next keystroke — without the abort, a slow
  // response for "gta" can land after the one for "gta 6" and overwrite it.
  useEffect(() => {
    const q = value.trim();
    if (q.length < 2 || q === initialQuery) { setSuggestions([]); return; }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(q)}&locale=${locale}&limit=6`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data = (await res.json()) as { results?: Suggestion[] };
        setSuggestions(data.results ?? []);
        setOpen(true);
      } catch {
        // An aborted request is the normal path, not an error.
      }
    }, 220);

    return () => { clearTimeout(timer); controller.abort(); };
  }, [value, locale, initialQuery]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <div ref={boxRef} className="relative max-w-2xl">
      <form
        action={`/${locale}/search`}
        method="get"
        onSubmit={e => {
          e.preventDefault();
          setOpen(false);
          router.push(`/${locale}/search?q=${encodeURIComponent(value.trim())}`);
        }}
        role="search"
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            value={value}
            onChange={e => setValue(e.target.value)}
            onFocus={() => suggestions.length > 0 && setOpen(true)}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            autoComplete="off"
            className="w-full h-11 pl-10 pr-3 rounded border border-border-strong bg-surface text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
          />
        </div>
        <button type="submit" className="btn btn-primary h-11 px-5">{labels.submit}</button>
      </form>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 left-0 right-0 mt-1 bg-surface border border-border rounded shadow-lg overflow-hidden">
          {suggestions.map(s => (
            <li key={s.slug}>
              <Link
                href={`/${locale}/news/${s.slug}`}
                onClick={() => setOpen(false)}
                className="block px-4 py-2.5 text-step-0 hover:bg-bg-subtle border-b border-border last:border-0"
              >
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
