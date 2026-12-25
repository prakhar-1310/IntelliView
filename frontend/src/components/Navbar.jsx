import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenIcon,
  BrainCircuitIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  MenuIcon,
  ShieldAlertIcon,
  TrendingUpIcon,
  TrophyIcon,
  XIcon,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { useIsAdmin } from "../hooks/useIsAdmin";

// `match` lists the paths that belong to a section, so its link stays highlighted there
const LINKS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon, match: ["/dashboard", "/session/"] },
  { to: "/problems", label: "Problems", icon: BookOpenIcon, match: ["/problem", "/add-problem"] },
  { to: "/mock-interview", label: "Mock AI", icon: BrainCircuitIcon, match: ["/mock-interview"] },
  { to: "/contests", label: "Contests", icon: TrophyIcon, match: ["/contests"] },
  { to: "/resources", label: "Resources", icon: LibraryIcon, match: ["/resources"] },
  { to: "/codefolio", label: "CodeFolio", icon: TrendingUpIcon, match: ["/codefolio"] },
];

const ADMIN_LINK = { to: "/admin/sessions", label: "Admin", icon: ShieldAlertIcon, match: ["/admin"] };

function Navbar() {
  const pathname = usePathname();
  const { isAdmin } = useIsAdmin();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const links = isAdmin ? [...LINKS, ADMIN_LINK] : LINKS;

  const renderLink = ({ to, label, icon, match }) => {
    const Icon = icon;
    const isActive = match.some((path) => pathname.startsWith(path));

    return (
      <Link
        key={to}
        href={to}
        onClick={() => setIsMenuOpen(false)}
        aria-current={isActive ? "page" : undefined}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold tracking-wider uppercase whitespace-nowrap transition-colors ${
          isActive ? "bg-primary text-white" : "text-black/60 hover:bg-black/5 hover:text-black"
        }`}
      >
        <Icon className="size-4 shrink-0" />
        {label}
      </Link>
    );
  };

  return (
    <nav className="bg-cream/90 backdrop-blur-md border-b border-black/5 sticky top-0 z-50 shadow-sm shrink-0">
      {/* Full width: logo on the left edge, links and account on the right edge */}
      <div className="px-4 sm:px-6 lg:px-10 h-18 flex items-center justify-between gap-6">
        <Link href="/dashboard" className="flex items-center gap-3 shrink-0">
          <div className="size-10 shrink-0 bg-primary rounded-full flex items-center justify-center overflow-hidden shadow-lg">
            <img src="/logo.png" alt="" className="size-6 object-contain" />
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-black text-xl text-primary font-serif tracking-tighter uppercase leading-none">
              IntelliView
            </span>
            <span className="hidden sm:block text-[10px] text-black/50 font-medium tracking-wider uppercase leading-none whitespace-nowrap">
              Where Interviews meet Execution
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-1">{links.map(renderLink)}</div>
          <UserButton />
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            className="xl:hidden p-2 rounded-lg text-primary hover:bg-black/5 transition-colors"
          >
            {isMenuOpen ? <XIcon className="size-6" /> : <MenuIcon className="size-6" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="xl:hidden absolute top-full inset-x-0 bg-cream border-b border-black/10 shadow-lg px-4 sm:px-6 py-3 flex flex-col gap-1">
          {links.map(renderLink)}
        </div>
      )}
    </nav>
  );
}

export default Navbar;
