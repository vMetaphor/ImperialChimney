"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isFeaturedServicePath, isLocationServicePath } from "../lib/navRoutes";
import { siteConfig, telHref } from "../lib/seo";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/service-areas", label: "Service Areas" },
  {
    href: "/projects",
    label: "Projects",
    children: [
      { href: "/projects", label: "Project Spotlights" },
      { href: "/blog", label: "Blog" }
    ]
  },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" }
];

export default function Header() {
  const pathname = usePathname();

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    if (href === "/services") {
      return isFeaturedServicePath(pathname);
    }
    if (href === "/service-areas") {
      return isLocationServicePath(pathname);
    }
    return pathname.startsWith(href);
  };

  const isItemActive = (item) =>
    item.children ? item.children.some((child) => isActive(child.href)) : isActive(item.href);

  const handleToggle = () => {
    if (typeof document === "undefined") return;
    document.body.classList.toggle("nav-open");
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="logo-wrap">
          <Link href="/" className="logo-link">
            <img
              src="/assets/img/logo.png"
              alt="Imperial Chimney & Masonry - Trusted Craftsmanship"
              className="logo-img"
            />
          </Link>
        </div>
        <button
          className="nav-toggle"
          type="button"
          aria-label="Toggle navigation"
          onClick={handleToggle}
        >
          <span className="nav-toggle-bar"></span>
          <span className="nav-toggle-bar"></span>
          <span className="nav-toggle-bar"></span>
        </button>
        <nav className="main-nav">
          <ul>
            {navItems.map((item) => {
              const active = isItemActive(item);
              const classes = [active ? "active" : "", item.children ? "has-submenu" : ""]
                .filter(Boolean)
                .join(" ");
              return (
                <li key={item.href} className={classes || undefined}>
                  <Link
                    href={item.href}
                    aria-current={active && !item.children ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                  {item.children ? (
                    <ul className="nav-submenu" aria-label={`${item.label} menu`}>
                      {item.children.map((child) => {
                        const childActive = isActive(child.href);
                        return (
                          <li key={child.href} className={childActive ? "active" : undefined}>
                            <Link
                              href={child.href}
                              aria-current={childActive ? "page" : undefined}
                            >
                              {child.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="header-cta">
          <a href={telHref} className="btn btn-call" data-call-cta="header">
            <span className="btn-call-label">Call</span> {siteConfig.phoneDisplay}
          </a>
          <Link href="/contact#estimate-form" className="btn btn-estimate">
            Get a Free Estimate
          </Link>
        </div>
      </div>
    </header>
  );
}
