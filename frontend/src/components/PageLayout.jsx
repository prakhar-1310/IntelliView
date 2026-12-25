import Navbar from "./Navbar";

/** Title band shown at the top of every page. `children` are the actions on the right. */
export function PageHeader({ icon, title, subtitle, children }) {
  return (
    <header className="border-b border-black/5 shrink-0">
      <div className="page-container py-8 lg:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="size-12 shrink-0 bg-primary text-white rounded-full flex items-center justify-center shadow-lg overflow-hidden">
            {icon}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl lg:text-4xl font-light text-primary tracking-tight">{title}</h1>
            {subtitle && <p className="text-base text-black/60 font-light mt-1">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="flex flex-wrap items-center gap-3 shrink-0">{children}</div>}
      </div>
    </header>
  );
}

/** Standard page: navbar, title band, then content in the shared page width. */
function PageLayout({ icon, title, subtitle, actions, children }) {
  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      {title && (
        <PageHeader icon={icon} title={title} subtitle={subtitle}>
          {actions}
        </PageHeader>
      )}
      <main className="page-container py-8">{children}</main>
    </div>
  );
}

export default PageLayout;
