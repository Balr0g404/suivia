#!/usr/bin/env bash
# Production stack checks. Usage: check-production.sh compose|image|stack|backup|accounts|dryrun <xlsx>|all
# Uses its own disposable Compose project, synthetic secrets and a temp dir;
# never reads .env and never touches the Sail stack or its volumes.
set -euo pipefail

cd "$(dirname "$0")/.."

PROJECT="mydiet-check-$$"
IMAGE="mydiet-check-app:$$"
BACKUP_IMAGE="mydiet-check-backup:$$"
TMP="$(mktemp -d)"
COMPOSE_FILE="docker-compose.prod.yml"
DB_USER=mydiet

fail() { echo "ÉCHEC : $*" >&2; exit 1; }
ok() { echo "ok : $*"; }

cleanup() {
    docker compose -p "$PROJECT" --env-file "$TMP/env" -f "$COMPOSE_FILE" -f "$TMP/override.yml" down -v --remove-orphans >/dev/null 2>&1 || true
    docker image rm -f "$IMAGE" "$BACKUP_IMAGE" >/dev/null 2>&1 || true
    rm -rf "$TMP"
}
trap cleanup EXIT

PORT="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"

cat > "$TMP/env" <<ENV
APP_KEY=base64:$(openssl rand -base64 32)
APP_URL=https://diet.example.test
DB_PASSWORD=$(openssl rand -hex 16)
ENV
cat > "$TMP/override.yml" <<YML
services:
  app:
    image: $IMAGE
    ports:
      - "127.0.0.1:$PORT:8080"
  backup:
    image: $BACKUP_IMAGE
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
assert app["environment"]["DB_HOST"] == "postgres"
assert app["environment"]["APP_ENV"] == "production"
assert app["depends_on"]["postgres"]["condition"] == "service_healthy"
assert "no-new-privileges:true" in app["security_opt"]
assert app["cap_drop"] == ["ALL"]
' || fail "assertions Compose"
    for var in APP_KEY APP_URL DB_PASSWORD; do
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
    in_image 'cd /app && php -r "exit(PHP_VERSION_ID >= 80400 && PHP_VERSION_ID < 80500 ? 0 : 1);"' || fail "PHP 8.4 attendu"
    in_image 'test ! -e /app/.env && test ! -e /app/docs && test ! -e /app/tests && test ! -e /app/node_modules' || fail "fichiers de développement dans l'image"
    in_image 'test -z "$(find / -xdev \( -name "*.xlsx" -o -name "*.dump" \) -not -path "/proc/*" -not -path "/usr/*" 2>/dev/null)"' || fail "classeur ou dump dans l'image"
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
    dc up -d --no-build --wait --wait-timeout 180 app >"$TMP/up.log" 2>&1 || { dc logs --no-color app >&2 || true; fail "démarrage de la stack"; }
    wait_code /up 200 30 || fail "/up ne répond pas 200"
    wait_code /login 200 10 || fail "/login ne répond pas 200"
    psql_db "select count(*) from migrations" | grep -qE '^[1-9]' || fail "migrations non appliquées"
    psql_db "create table check_marker (v text); insert into check_marker values ('synthetique')" >/dev/null
    dc up -d --no-build --force-recreate --no-deps --wait --wait-timeout 180 app >/dev/null 2>&1 || fail "recréation de l'app"
    [ "$(psql_db 'select v from check_marker')" = synthetique ] || fail "donnée perdue après recréation"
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

backup_sh() { dc run --rm -T --no-deps --entrypoint /usr/local/bin/backup.sh backup "$@"; }
in_backup() { dc run --rm -T --no-deps --entrypoint sh backup -c "$1"; }

check_backup() {
    [ -f docker/backup.sh ] || fail "docker/backup.sh est absent"
    build_image
    docker build --target backup -t "$BACKUP_IMAGE" . >"$TMP/build-backup.log" 2>&1 || { tail -30 "$TMP/build-backup.log" >&2; fail "build de l'image backup"; }
    [ "$(docker run --rm --entrypoint id "$BACKUP_IMAGE" -un)" = postgres ] || fail "backup doit tourner en postgres"
    dc up -d --no-build --wait --wait-timeout 180 app backup >"$TMP/up.log" 2>&1 || { dc logs --no-color >&2 || true; fail "démarrage avec backup"; }

    # Healthy right after the first dump (loop mode dumps at start).
    [ "$(dc ps backup --format '{{.Health}}')" = healthy ] || fail "backup devrait être sain après le premier dump"
    [ "$(in_backup 'ls /backups/mydiet-*.dump | wc -l')" -ge 1 ] || fail "aucun dump créé au démarrage"
    [ "$(in_backup 'stat -c %a /backups')" = 700 ] || fail "/backups doit être en 0700"

    # Synthetic data for two users.
    psql_db "create table check_users (id int primary key, email text); create table check_entries (user_id int references check_users(id), note text);
        insert into check_users values (1,'a@example.test'),(2,'b@example.test');
        insert into check_entries values (1,'a-1'),(1,'a-2'),(2,'b-1')" >/dev/null
    backup_sh once >/dev/null 2>&1 || fail "backup once a échoué"
    LATEST="$(in_backup 'ls -t /backups/mydiet-*.dump | head -1')"
    in_backup "pg_restore --list '$LATEST' >/dev/null" || fail "dump illisible"

    # Restore into a brand-new database and compare.
    psql_db "create database restore_check" >/dev/null
    in_backup "pg_restore --exit-on-error --no-owner --no-acl -d restore_check '$LATEST'" >/dev/null 2>&1 || fail "restauration en base neuve"
    q() { dc exec -T postgres psql -v ON_ERROR_STOP=1 -U "$DB_USER" -d "$1" -tA -c "$2"; }
    per_user="select u.email, string_agg(e.note, ',' order by e.note) from check_users u join check_entries e on e.user_id = u.id group by u.email order by u.email"
    [ "$(q mydiet "$per_user")" = "$(q restore_check "$per_user")" ] || fail "données restaurées différentes"
    [ "$(q restore_check "$per_user" | head -1)" = 'a@example.test|a-1,a-2' ] || fail "données du compte A incorrectes"
    [ "$(q restore_check "$per_user" | tail -1)" = 'b@example.test|b-1' ] || fail "données du compte B mélangées"
    [ "$(q mydiet 'select count(*) from migrations')" = "$(q restore_check 'select count(*) from migrations')" ] || fail "migrations différentes après restauration"

    # A truncated dump must fail loudly.
    in_backup "head -c 200 '$LATEST' > /backups/truncated.dump && ! pg_restore --list /backups/truncated.dump >/dev/null 2>&1 && rm /backups/truncated.dump" || fail "un dump tronqué ne doit pas être accepté"

    # A failing pg_dump keeps old dumps, leaves no temp/dump file and no new success marker.
    before="$(in_backup 'ls /backups | sort; cat /backups/.last-success')"
    if dc run --rm -T --no-deps -e PGPASSWORD=wrong --entrypoint /usr/local/bin/backup.sh backup once >/dev/null 2>&1; then
        fail "backup once doit échouer avec un mauvais mot de passe"
    fi
    [ "$before" = "$(in_backup 'ls /backups | sort; cat /backups/.last-success')" ] || fail "un échec a modifié /backups"

    # Retention only after success, only for the expected pattern.
    in_backup 'touch -d "20 days ago" /backups/mydiet-20000101-000000+0100.AAAAAA.dump /backups/autre.txt'
    if dc run --rm -T --no-deps -e PGPASSWORD=wrong --entrypoint /usr/local/bin/backup.sh backup once >/dev/null 2>&1; then fail "échec attendu"; fi
    in_backup 'test -e /backups/mydiet-20000101-000000+0100.AAAAAA.dump' || fail "purge faite malgré l'échec"
    backup_sh once >/dev/null 2>&1 || fail "backup once"
    in_backup 'test ! -e /backups/mydiet-20000101-000000+0100.AAAAAA.dump' || fail "ancien dump non purgé"
    in_backup 'test -e /backups/autre.txt' || fail "fichier hors motif purgé"

    # Stale success marker makes the healthcheck fail.
    backup_sh health >/dev/null 2>&1 || fail "health devrait réussir juste après un dump"
    in_backup 'echo $(( $(date +%s) - 100000 )) > /backups/.last-success'
    if backup_sh health >/dev/null 2>&1; then fail "health devrait échouer avec un marqueur vieux de 27 h"; fi
    ok "backup : dump atomique, restauration en base neuve, dump tronqué, échec sans effet, rétention, santé"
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
    dc up -d --no-build --wait --wait-timeout 180 app >"$TMP/up.log" 2>&1 || { dc logs --no-color app >&2 || true; fail "démarrage de la stack"; }
    local pass_a pass_b
    pass_a="Aa1!$(openssl rand -hex 12)"; pass_b="Bb2?$(openssl rand -hex 12)"
    artisan app:create-admin a@example.test --name=Alice --password="$pass_a" >/dev/null || fail "création du compte A"
    artisan app:create-admin b@example.test --name=Bob --password="$pass_b" >/dev/null || fail "création du compte B"
    [ "$(psql_db "select count(*) from users where is_admin and email in ('a@example.test','b@example.test')")" = 2 ] || fail "comptes non administrateurs"

    dc exec -T app mkdir -p /tmp/mydiet-import
    make_workbook /tmp/mydiet-import/a.xlsx Pomme:100:52 Poire:150:85 Riz:200:260 || fail "classeur synthétique A"
    make_workbook /tmp/mydiet-import/b.xlsx Banane:120:107 || fail "classeur synthétique B"

    # Two accounts exist, so the target must be explicit.
    if artisan diet:import-spreadsheet /tmp/mydiet-import/b.xlsx >/dev/null 2>&1; then fail "import sans --user accepté avec deux comptes"; fi
    artisan diet:import-spreadsheet /tmp/mydiet-import/b.xlsx --user=b@example.test >/dev/null || fail "import du compte B"

    snapshot() { psql_db "select md5(coalesce(string_agg(t::text, '|' order by t::text), '')) from (select fe.* from food_entries fe join users u on u.id = fe.user_id where u.email = '$1') t"; }
    count_of() { psql_db "select count(*) from food_entries fe join users u on u.id = fe.user_id where u.email = '$1'"; }
    local b_before; b_before="$(snapshot b@example.test)"
    [ "$(count_of b@example.test)" = 1 ] || fail "B devrait avoir une entrée"

    artisan diet:import-spreadsheet /tmp/mydiet-import/a.xlsx --user=a@example.test --dry-run | grep -q 'Simulation' || fail "dry-run sans bandeau de simulation"
    [ "$(count_of a@example.test)" = 0 ] || fail "le dry-run a écrit des données"

    artisan diet:import-spreadsheet /tmp/mydiet-import/a.xlsx --user=a@example.test | grep -q 'Importées : 3' || fail "import A : 3 lignes attendues"
    [ "$(count_of a@example.test)" = 3 ] || fail "A devrait avoir 3 entrées"
    artisan diet:import-spreadsheet /tmp/mydiet-import/a.xlsx --user=a@example.test | grep -q 'Déjà présentes : 3' || fail "second import non idempotent"
    [ "$(count_of a@example.test)" = 3 ] || fail "le second import a ajouté des lignes"
    [ "$b_before" = "$(snapshot b@example.test)" ] || fail "les données de B ont changé"
    dc exec -T app rm -rf /tmp/mydiet-import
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
    dc exec -T app mkdir -p /tmp/mydiet-import
    docker cp "$file" "$(dc ps -q app):/tmp/mydiet-import/classeur.xlsx"
    artisan diet:import-spreadsheet /tmp/mydiet-import/classeur.xlsx --user=jetable@example.test --dry-run >"$TMP/report.txt" || fail "dry-run en échec"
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
    backup) check_backup ;;
    accounts) check_accounts ;;
    dryrun) check_dryrun "${2:-}" ;;
    all) check_compose; check_image; check_stack; check_backup; check_accounts ;;
    *) fail "usage : $0 compose|image|stack|backup|accounts|all" ;;
esac
