import { Head } from '@inertiajs/react';

export default function TransitIndex({ date }: { date: string }) {
    return (
        <>
            <Head title="Suivi transit" />
            <h1 className="p-4 text-xl font-semibold">
                Suivi transit du {date}
            </h1>
        </>
    );
}
