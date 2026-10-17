import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center text-primary">
                <AppLogoIcon className="size-7" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate font-heading text-lg leading-tight font-bold tracking-tight">
                    MyDiet
                </span>
            </div>
        </>
    );
}
