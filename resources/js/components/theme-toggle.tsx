import { Moon, Sun } from 'lucide-react';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';

/** Switches between the light and dark theme; the "system" choice stays in the settings. */
export function ThemeToggle() {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const dark = resolvedAppearance === 'dark';
    const label = dark ? 'Passer en mode clair' : 'Passer en mode sombre';

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton
                    tooltip={label}
                    aria-label={label}
                    data-test="theme-toggle"
                    className="[@media(pointer:coarse)]:min-h-11"
                    onClick={() => updateAppearance(dark ? 'light' : 'dark')}
                >
                    {dark ? <Sun /> : <Moon />}
                    <span>{dark ? 'Mode clair' : 'Mode sombre'}</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
