import Link from 'next/link';
import { btn } from '@/components/btn';
export default function NotFound() { return <main className="wrap grid min-h-svh content-center justify-items-start gap-5"><h1 className="sign text-4xl">Não achei esta página</h1><p className="max-w-md text-lg">O endereço mudou ou foi escrito errado.</p><Link href="/" className={btn('bone')}>Voltar ao início</Link></main>; }
