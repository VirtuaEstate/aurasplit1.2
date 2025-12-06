import type { Locale } from '@/i18n-config';

export default function HowItWorksPage({
  params,
}: {
  params: { locale: Locale };
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-serif text-2xl mb-4">How it works</h1>
      <p className="text-sm text-neutral-700">
        Qui metteremo la sezione “3 semplici step” in stile Microperfumes.
      </p>
    </div>
  );
}
