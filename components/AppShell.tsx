import Link from 'next/link';
import Logo from './Logo';
import LogoutButton from './LogoutButton';

export interface NavItem {
  href: string;
  label: string;
}

export default function AppShell({
  children,
  navItems,
  userName,
}: {
  children: React.ReactNode;
  navItems: NavItem[];
  userName: string;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-cyclone-black text-white sticky top-0 z-10 shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Logo height={32} />
            <nav className="hidden md:flex items-center gap-5">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-gray-200 hover:text-cyclone-red transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-300 hidden sm:inline">Olá, {userName}</span>
            <LogoutButton />
          </div>
        </div>
        <nav className="md:hidden flex overflow-x-auto gap-4 px-4 pb-3">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-gray-200 whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
