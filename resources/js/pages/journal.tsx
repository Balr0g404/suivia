import { Head } from '@inertiajs/react';

export default function Journal({ date }: { date: string }) {
    return (
        <>
            <Head title="Journal" />
            <h1 className="p-4 text-xl font-semibold">Journal du {date}</h1>
        </>
    );
}
