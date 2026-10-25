#!/usr/bin/env bash
# Production stack checks. Usage: check-production.sh compose|image|stack|accounts|dryrun <xlsx>|all
# Uses its own disposable Compose project, synthetic secrets and a temp dir;
# never reads .env and never touches the Sail stack or its volumes.
set -euo pipefail

cd "$(dirname "$0")/.."

PROJECT="suivia-check-$$"
IMAGE="suivia-check-app:$$"
TMP="$(mktemp -d)"
COMPOSE_FILE="docker-compose.prod.yml"
DB_USER=mydiet

fail() { echo "ÉCHEC : $*" >&2; exit 1; }
ok() { echo "ok : $*"; }

cleanup() {
    docker compose -p "$PROJECT" --env-file "$TMP/env" -f "$COMPOSE_FILE" -f "$TMP/override.yml" down -v --remove-orphans >/dev/null 2>&1 || true
    docker image rm -f "$IMAGE" >/dev/null 2>&1 || true
    rm -rf "$TMP"
}
trap cleanup EXIT

PORT="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"

cat > "$TMP/env" <<ENV
APP_KEY=base64:$(openssl rand -base64 32)
APP_URL=https://suivia.example.test
DB_PASSWORD=$(openssl rand -hex 16)
VAPID_SUBJECT=mailto:suivia@example.test
MAIL_HOST=mail.example.test
MAIL_USERNAME=suivia@example.test
MAIL_FROM_ADDRESS=suivia@example.test
VAPID_PUBLIC_KEY=$(openssl rand -base64 65 | tr '+/' '-_' | tr -d '=\n')
VAPID_PRIVATE_KEY=$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n')
ENV
cat > "$TMP/override.yml" <<YML
services:
  app:
    image: $IMAGE
    ports:
      - "127.0.0.1:$PORT:8080"
  scheduler:
    image: $IMAGE
YML

dc() { docker compose -p "$PROJECT" --env-file "$TMP/env" -f "$COMPOSE_FILE" -f "$TMP/override.yml" "$@"; }

check_compose() {
    [ -f "$COMPOSE_FILE" ] || fail "$COMPOSE_FILE est absent"
    docker compose --env-file "$TMP/env" -f "$COMPOSE_FILE" config --quiet || fail "Compose invalide"
    docker compose --env-file "$TMP/env" -f "$COMPOSE_FILE" config --format json | python3 -c '
import json, sys
cfg = json.load(sys.stdin)
for name, svc in cfg["services"].items():
    assert "ports" not in svc, f"{name} publie des ports"
    assert "container_name" not in svc, f"{name} fixe un container_name"
    assert svc.get("restart") == "unless-stopped", f"{name} sans restart unless-stopped"
    assert svc["logging"]["options"]["max-size"] == "10m", f"{name} sans rotation des logs"
app = cfg["services"]["app"]
assert "8080" in [str(p) for p in app.get("expose", [])], "app doit exposer 8080"
assert app["environment"]["TRUSTED_PROXIES"] == "10.0.0.0/8,172.16.0.0/12,192.168.0.0/16", "plages Docker privées attendues par défaut"
assert app["environment"]["DB_HOST"] == "postgres"
assert app["environment"]["APP_ENV"] == "production"
assert app["depends_on"]["postgres"]["condition"] == "service_healthy"
assert "no-new-privileges:true" in app["security_opt"]
assert app["cap_drop"] == ["ALL"]
scheduler = cfg["services"]["scheduler"]
assert scheduler["entrypoint"] == ["php", "artisan", "schedule:work"], "le planificateur doit lancer schedule:work à la place de l entrypoint du serveur web"
assert not scheduler.get("command"), "pas de command : le planificateur est lancé par l entrypoint (un entrypoint vide n est pas accepté par toutes les versions de Compose)"
assert scheduler["depends_on"]["app"]["condition"] == "service_healthy", "le planificateur attend les migrations"
assert scheduler["environment"]["DB_HOST"] == "postgres"
for var in ("VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"):
    assert app["environment"][var], f"{var} absente de app"
    assert scheduler["environment"][var], f"{var} absente du planificateur"
assert "no-new-privileges:true" in scheduler["security_opt"] and scheduler["cap_drop"] == ["ALL"]
' || fail "assertions Compose"
    for var in APP_KEY APP_URL DB_PASSWORD VAPID_SUBJECT VAPID_PUBLIC_KEY VAPID_PRIVATE_KEY; do
        grep -v "^$var=" "$TMP/env" > "$TMP/env.missing"
        if docker compose --env-file "$TMP/env.missing" -f "$COMPOSE_FILE" config --quiet >/dev/null 2>&1; then
            fail "Compose accepte l'absence de $var"
        fi
    done
    ok "Compose valide, sans port public, variables obligatoires exigées"
}

build_image() {
    docker build --target app -t "$IMAGE" . >"$TMP/build.log" 2>&1 || { tail -30 "$TMP/build.log" >&2; fail "build de l'image"; }
}

in_image() { docker run --rm --entrypoint sh "$IMAGE" -c "$1"; }

check_image() {
    [ -f Dockerfile ] || fail "Dockerfile est absent"
    build_image
    [ "$(docker image inspect "$IMAGE" --format '{{.Architecture}}')" = amd64 ] || fail "plateforme inattendue"
    [ "$(in_image 'id -u')" != 0 ] || fail "l'image s'exécute en root"
    in_image 'test -d /app/public/build && test ! -e /app/public/hot' || fail "public/build absent ou public/hot présent"
    for ext in pdo_pgsql mbstring intl zip dom xmlreader Zend\ OPcache; do
        in_image "php -m | grep -qix '$ext'" || fail "extension $ext absente"
    done
    in_image 'cd /app && php -r "exit(PHP_VERSION_ID >= 80512 && PHP_VERSION_ID < 80600 ? 0 : 1);"' || fail "PHP 8.5.12 minimum attendu"
    for ext in curl openssl; do
        in_image "php -m | grep -qix '$ext'" || fail "extension $ext absente"
    done
    in_image 'ls /app/public/manifest.webmanifest /app/public/sw.js /app/public/icon-192.png /app/public/icon-512.png >/dev/null' || fail "fichiers de l'application installable absents"
    in_image 'ls /app/public/ocr/models/*/det.onnx /app/public/ocr/models/*/rec.onnx /app/public/ocr/models/*/dict.txt /app/public/ocr/ort-*/ort-wasm-simd-threaded.wasm >/dev/null' || fail "modèles ou moteur WebAssembly absents de l'image"
    in_image 'test ! -e /app/.env && test ! -e /app/docs && test ! -e /app/tests && test ! -e /app/node_modules' || fail "fichiers de développement dans l'image"
    in_image 'test -z "$(find / -xdev \( -name "*.xlsx" -o -name "*.dump" -o -name "*.sqlite*" \) -not -path "/proc/*" -not -path "/usr/*" 2>/dev/null)"' || fail "classeur ou dump dans l'image"
    in_image '! command -v node && ! command -v npm && ! command -v composer && ! command -v git' || fail "Node, Composer ou Git dans le runtime"
    in_image '! touch /app/app/probe 2>/dev/null && ! touch /app/vendor/probe 2>/dev/null' || fail "code inscriptible"
    in_image 'touch /app/storage/logs/probe && touch /app/bootstrap/cache/probe && rm /app/storage/logs/probe /app/bootstrap/cache/probe' || fail "caches non inscriptibles"
    in_image 'command -v curl >/dev/null' || fail "curl absent pour le healthcheck"
    in_image '! getcap /usr/local/bin/frankenphp 2>/dev/null | grep -q .' || fail "capability sur frankenphp"
    ok "image : non root, assets, extensions, aucun outil de build ni fichier privé"
}

http_code() { curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:$PORT$1" || true; }

wait_code() { # path expected seconds
    local i
    for i in $(seq 1 "$3"); do
        [ "$(http_code "$1")" = "$2" ] && return 0
        sleep 1
    done
    return 1
}

psql_db() { dc exec -T postgres psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d mydiet -tA -c "$1"; }

check_stack() {
    build_image
    dc up -d --no-build --wait --wait-timeout 180 app scheduler >"$TMP/up.log" 2>&1 || { cat "$TMP/up.log" >&2; dc logs --no-color app scheduler >&2 || true; fail "démarrage de la stack"; }
    wait_code /up 200 30 || fail "/up ne répond pas 200"
    wait_code /login 200 10 || fail "/login ne répond pas 200"
    ocr_dir="$(python3 -c "import json; print(json.load(open('scripts/ocr-models.json'))['directory'])")"
    ort_version="$(python3 -c "import json; print(json.load(open('package.json'))['dependencies']['onnxruntime-web'])")"
    curl -sI "http://127.0.0.1:$PORT/ocr/models/$ocr_dir/det.onnx" | grep -qi '^cache-control: public, max-age=31536000, immutable' || fail "modèle OCR sans cache long"
    curl -sI "http://127.0.0.1:$PORT/ocr/ort-$ort_version/ort-wasm-simd-threaded.wasm" | grep -qi '^content-type: application/wasm' || fail "le .wasm n'est pas servi en application/wasm"
    curl -sI "http://127.0.0.1:$PORT/manifest.webmanifest" | grep -qi '^content-type: application/manifest+json' || fail "manifeste non servi en application/manifest+json"
    curl -sI "http://127.0.0.1:$PORT/sw.js" | grep -qiE '^content-type: (text|application)/javascript' || fail "sw.js non servi en JavaScript"
    curl -sI "http://127.0.0.1:$PORT/sw.js" | grep -qi '^cache-control: no-cache' || fail "sw.js doit être revalidé à chaque visite"
    schedule="$(dc exec -T scheduler php artisan schedule:list 2>&1)" || fail "schedule:list"
    echo "$schedule" | grep -q 'treatments:remind' || fail "rappels non planifiés"
    echo "$schedule" | grep -q 'treatments:generate' || fail "génération des prises non planifiée"
    [ "$(dc ps --status running --services | grep -c '^scheduler$')" = 1 ] || fail "le planificateur ne tourne pas"
    psql_db "select count(*) from migrations" | grep -qE '^[1-9]' || fail "migrations non appliquées"
    psql_db "create table check_marker (v text); insert into check_marker values ('synthetique')" >/dev/null
    dc down >/dev/null 2>&1 || fail "arrêt de la stack"
    dc up -d --no-build --wait --wait-timeout 180 app >/dev/null 2>&1 || fail "redémarrage de la stack"
    [ "$(psql_db 'select v from check_marker')" = synthetique ] || fail "donnée perdue après suppression des conteneurs"
    [ "$(psql_db 'select count(*) from migrations' | tr -d ' ')" -ge 1 ] || fail "migrations perdues"
    if docker run --rm -e APP_ENV=production -e APP_URL=https://x.test -e DB_PASSWORD=x "$IMAGE" >"$TMP/nokey.log" 2>&1; then
        fail "l'entrypoint démarre sans APP_KEY"
    fi
    grep -q 'APP_KEY' "$TMP/nokey.log" || fail "message APP_KEY absent"
    dc stop postgres >/dev/null 2>&1
    wait_code /up 503 20 || fail "/up devrait répondre 503 sans base"
    curl -s --max-time 5 "http://127.0.0.1:$PORT/up" | grep -qiE 'sqlstate|password|postgres' && fail "/up divulgue des détails"
    dc start postgres >/dev/null 2>&1
    wait_code /up 200 60 || fail "/up ne revient pas à 200"
    ok "stack : migrations, persistance, clé obligatoire, 503 sans base puis reprise"
}

make_workbook() { # path, then "name:grams:kcal" triples
    local path="$1"; shift
    dc exec -T app php -r '
require "/app/vendor/autoload.php";
$w = new OpenSpout\Writer\XLSX\Writer();
$w->openToFile($argv[1]);
$w->getCurrentSheet()->setName("Sauvegarde");
$w->addRow(OpenSpout\Common\Entity\Row::fromValues(["Aliment", "Quantité (g)", "Kcal", "Date", "Repas"]));
$style = (new OpenSpout\Common\Entity\Style\Style())->withFormat("yyyy-mm-dd");
foreach (array_slice($argv, 2) as $i => $triple) {
    [$name, $g, $k] = explode(":", $triple);
    $w->addRow(new OpenSpout\Common\Entity\Row([
        OpenSpout\Common\Entity\Cell::fromValue($name), OpenSpout\Common\Entity\Cell::fromValue((int) $g),
        OpenSpout\Common\Entity\Cell::fromValue((int) $k),
        OpenSpout\Common\Entity\Cell::fromValue(new DateTimeImmutable("2020-11-".(10 + $i)), $style),
        OpenSpout\Common\Entity\Cell::fromValue("Déjeuner"),
    ]));
}
$w->close();
' "$path" "$@"
}

artisan() { dc exec -T app php artisan "$@"; }

check_accounts() {
    build_image
    dc up -d --no-build --wait --wait-timeout 180 app >"$TMP/up.log" 2>&1 || { cat "$TMP/up.log" >&2; dc logs --no-color app scheduler >&2 || true; fail "démarrage de la stack"; }
    local pass_a pass_b out
    pass_a="Aa1!$(openssl rand -hex 12)"; pass_b="Bb2?$(openssl rand -hex 12)"
    artisan app:create-admin a@example.test --name=Alice --password="$pass_a" >/dev/null || fail "création du compte A"
    artisan app:create-admin b@example.test --name=Bob --password="$pass_b" >/dev/null || fail "création du compte B"
    [ "$(psql_db "select count(*) from users where is_admin and email in ('a@example.test','b@example.test')")" = 2 ] || fail "comptes non administrateurs"

    dc exec -T app mkdir -p /tmp/suivia-import
    make_workbook /tmp/suivia-import/a.xlsx Pomme:100:52 Poire:150:85 Riz:200:260 || fail "classeur synthétique A"
    make_workbook /tmp/suivia-import/b.xlsx Banane:120:107 || fail "classeur synthétique B"

    # Two accounts exist, so the target must be explicit.
    if artisan diet:import-spreadsheet /tmp/suivia-import/b.xlsx >/dev/null 2>&1; then fail "import sans --user accepté avec deux comptes"; fi
    artisan diet:import-spreadsheet /tmp/suivia-import/b.xlsx --user=b@example.test >/dev/null || fail "import du compte B"

    snapshot() { psql_db "select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from (select fe.* from food_entries fe join users u on u.id = fe.user_id where u.email = '$1') t"; }
    count_of() { psql_db "select count(*) from food_entries fe join users u on u.id = fe.user_id where u.email = '$1'"; }
    local b_before; b_before="$(snapshot b@example.test)"
    [ "$(count_of b@example.test)" = 1 ] || fail "B devrait avoir une entrée"

    out="$(artisan diet:import-spreadsheet /tmp/suivia-import/a.xlsx --user=a@example.test --dry-run)"
    grep -q 'Simulation' <<<"$out" || fail "dry-run sans bandeau de simulation"
    [ "$(count_of a@example.test)" = 0 ] || fail "le dry-run a écrit des données"

    out="$(artisan diet:import-spreadsheet /tmp/suivia-import/a.xlsx --user=a@example.test)"
    grep -q 'Importées : 3' <<<"$out" || fail "import A : 3 lignes attendues"
    [ "$(count_of a@example.test)" = 3 ] || fail "A devrait avoir 3 entrées"
    out="$(artisan diet:import-spreadsheet /tmp/suivia-import/a.xlsx --user=a@example.test)"
    grep -q 'Déjà présentes : 3' <<<"$out" || fail "second import non idempotent"
    [ "$(count_of a@example.test)" = 3 ] || fail "le second import a ajouté des lignes"
    [ "$b_before" = "$(snapshot b@example.test)" ] || fail "les données de B ont changé"
    dc exec -T app rm -rf /tmp/suivia-import
    ok "comptes : création, dry-run sans écriture, import ciblé idempotent, isolation entre comptes"
}

# Dry-run of a real workbook against a disposable account in a disposable stack.
# Prints counters only; the detailed report stays in the temp dir, deleted on exit.
check_dryrun() {
    local file="${1:-}"
    [ -n "$file" ] && [ -f "$file" ] || fail "usage : $0 dryrun <classeur.xlsx>"
    build_image
    dc up -d --no-build --wait --wait-timeout 180 app >"$TMP/up.log" 2>&1 || fail "démarrage de la stack"
    artisan app:create-admin jetable@example.test --name=Jetable --password="Aa1!$(openssl rand -hex 12)" >/dev/null || fail "compte jetable"
    dc exec -T app mkdir -p /tmp/suivia-import
    docker cp "$file" "$(dc ps -q app):/tmp/suivia-import/classeur.xlsx"
    dc exec -T -u root app chmod 644 /tmp/suivia-import/classeur.xlsx
    artisan diet:import-spreadsheet /tmp/suivia-import/classeur.xlsx --user=jetable@example.test --dry-run >"$TMP/report.txt" || fail "dry-run en échec"
    grep -E '^(Simulation|Lignes lues|Importées|Déjà présentes|Écartées|Aliments)' "$TMP/report.txt" | sed 's/^Simulation.*/Simulation : aucune donnée écrite./'
    echo "Motifs d'écart (sans détail) :"
    grep -E '^  ligne ' "$TMP/report.txt" | sed -E 's/^  ligne [0-9]+ : //; s/\(.*\)//' | sort | uniq -c | sort -rn
    [ "$(psql_db 'select count(*) from food_entries')" = 0 ] || fail "le dry-run a écrit des entrées"
    [ "$(psql_db 'select count(*) from foods')" = 0 ] || fail "le dry-run a écrit des aliments"
    ok "dry-run réel : zéro écriture"
}

case "${1:-all}" in
    compose) check_compose ;;
    image) check_image ;;
    stack) check_stack ;;
    accounts) check_accounts ;;
    dryrun) check_dryrun "${2:-}" ;;
    all) check_compose; check_image; check_stack; check_accounts ;;
    *) fail "usage : $0 compose|image|stack|accounts|all" ;;
esac
