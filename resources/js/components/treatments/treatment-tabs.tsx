import { Link } from "@inertiajs/react";
import { useCurrentUrl } from "@/hooks/use-current-url";
import { cn } from "@/lib/utils";
import { manage, show } from "@/routes/treatments";

const TABS = [
    { id: "today", title: "Prises du jour", href: show },
    { id: "manage", title: "Mes traitements", href: manage },
] as const;

export function TreatmentTabs() {
    const { currentUrl } = useCurrentUrl();
    const active = currentUrl.split("?")[0].startsWith("/traitements/gestion")
        ? "manage"
        : "today";

    return (
        <nav
            aria-label="Sections des traitements"
            className="flex gap-1 rounded-lg bg-muted p-1"
        >
            {TABS.map((tab) => (
                <Link
                    key={tab.id}
                    href={tab.href()}
                    aria-current={active === tab.id ? "page" : undefined}
                    className={cn(
                        "flex min-h-11 flex-1 items-center justify-center rounded-md px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap",
                        active === tab.id
                            ? "bg-background text-foreground shadow-soft"
                            : "text-muted-foreground hover:text-foreground",
                    )}
                >
                    {tab.title}
                </Link>
            ))}
        </nav>
    );
}
