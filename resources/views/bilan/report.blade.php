<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>Bilan alimentaire — {{ $name }}</title>
    <style>
        @page { margin: 22mm 18mm 20mm; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10pt; color: #1f2933; line-height: 1.45; }
        h1 { font-size: 18pt; margin: 0 0 2mm; }
        .meta { color: #52606d; margin: 0 0 8mm; padding-bottom: 4mm; border-bottom: 1px solid #cbd2d9; }
        .group { margin: 0 0 6mm; page-break-inside: avoid; }
        h2 { font-size: 12pt; margin: 0 0 2mm; padding: 1.5mm 3mm; background: #e4f1f4; }
        table { width: 100%; border-collapse: collapse; }
        th { width: 28%; text-align: left; vertical-align: top; padding: 1.5mm 3mm; font-weight: bold; color: #323f4b; }
        td { vertical-align: top; padding: 1.5mm 3mm; border-bottom: 1px solid #e4e7eb; }
        .empty { color: #7b8794; font-style: italic; }
        .footer { position: fixed; bottom: -14mm; left: 0; right: 0; font-size: 8pt; color: #7b8794; text-align: center; }
    </style>
</head>
<body>
    <div class="footer">Bilan alimentaire de {{ $name }} — {{ $date }} — document déclaratif, rempli par la personne</div>

    <h1>Bilan alimentaire : goûts et aversions</h1>
    <p class="meta">{{ $name }} · établi le {{ $date }}</p>

    @forelse ($groups as $group)
        <div class="group">
            <h2>{{ $group['label'] }}</h2>
            <table>
                @foreach ($group['rows'] as $row)
                    <tr>
                        <th>{{ $row['label'] }}</th>
                        <td>{!! nl2br(e($row['content'])) !!}</td>
                    </tr>
                @endforeach
            </table>
        </div>
    @empty
        <p class="empty">Aucune réponse n’a encore été renseignée.</p>
    @endforelse

    @if (count($blank) > 0)
        <p class="empty">Non renseigné : {{ implode(', ', $blank) }}.</p>
    @endif
</body>
</html>
