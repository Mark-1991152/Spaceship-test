'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, MessageSquare, TruckIcon, FlaskConical } from 'lucide-react';

const links = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/chat', label: 'AI Assistant', icon: MessageSquare },
  { href: '/explore', label: 'Explorer', icon: FlaskConical },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <header className="border-b border-white/10 bg-black/20 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center gap-8">
        <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold text-white">
          <TruckIcon size={18} className="text-indigo-400" />
          <span>LogiSense</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition ${
                  active
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
                }`}
              >
                <Icon size={14} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
