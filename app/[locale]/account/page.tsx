import type { Locale } from '@/i18n-config';

export default function AccountPage({
  params,
}: {
  params: { locale: Locale };
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-serif text-2xl mb-4">Il mio account</h1>
      <p className="text-sm text-neutral-700">
        Qui collegheremo login, ordini e gruppi prenotati.
      </p>
    </div>
  );
}
