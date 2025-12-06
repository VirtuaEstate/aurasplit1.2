import { redirect } from 'next/navigation';

export default function RootPage() {
  // in teoria non ci arrivi mai se il middleware è attivo,
  // ma per sicurezza fai fallback su /en
  redirect('/en');
}
