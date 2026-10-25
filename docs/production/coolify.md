# Déploiement de Suivia sur Coolify (suivia.example.com)

Ce guide décrit la mise en ligne sur le Coolify existant. **Rien de ce qui suit n'a été exécuté sur le serveur** : seule la stack locale a été testée (voir « Ce qui a été vérifié »). Aucun secret ne doit entrer dans Git.

## 1. Prérequis

- Un enregistrement DNS `A` (et `AAAA` si le VPS a une IPv6) `suivia.example.com` vers le VPS.
- Le dépôt accessible par Coolify (clé de déploiement ou GitHub App).
- Un compte SMTP (boîte mail ou service transactionnel) pour la réinitialisation de mot de passe.

## 2. Créer l'application

1. *Project → New resource → Git repository* (ou *Private repository*), branche `main`.
2. **Build Pack : Docker Compose**. *Base directory* : `/`. *Docker Compose Location* : `/docker-compose.prod.yml`. Laisser le mode **Raw désactivé** (Coolify doit générer ses labels et réseaux).
3. **Domaine du service `app`** : `https://suivia.example.com:8080` (8080 est le port *interne* ; l'URL publique reste `https://suivia.example.com`). Aucun domaine sur `postgres`.
4. Ne publier aucun port sur le VPS : le Compose n'utilise que `expose`, et ne fixe ni `container_name` ni port hôte. Seul le proxy Coolify écoute en 80/443.
5. Renseigner les variables (section 3) **avant** le premier déploiement, puis *Deploy*.
6. Une fois le certificat émis, activer HSTS au niveau du proxy (middleware ou labels Traefik personnalisés du service `app` dans Coolify, sans `includeSubDomains` ni preload) et vérifier la redirection HTTP → HTTPS.

## 3. Variables

| Variable | Origine | Valeur |
| --- | --- | --- |
| `APP_ENV`, `APP_DEBUG`, locale, fuseau, sessions, cache, queue | **imposées** par le Compose | `production`, `false`, `fr`, `Europe/Paris`, `database`, `database`, `sync` |
| `APP_URL` | à saisir | `https://suivia.example.com` |
| `APP_KEY` | **à générer une seule fois** | voir ci-dessous |
| `DB_PASSWORD` | à générer | secret long et aléatoire (`openssl rand -hex 24`) |
| `DB_DATABASE`, `DB_USERNAME` | optionnelles | `mydiet` par défaut |
| `TRUSTED_PROXIES` | optionnelle | plages Docker privées par défaut, voir section 4 |
| `MAIL_MAILER` | imposée par défaut | `smtp` |
| `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_FROM_ADDRESS` | **à saisir** | serveur SMTP, identifiant (souvent l'adresse complète) et adresse d'expéditeur |
| `MAIL_PORT` | optionnelle | `587` par défaut |
| `MAIL_PASSWORD` | **à fournir** | mot de passe SMTP (ne jamais utiliser le mailer `log` en production : les liens de réinitialisation y seraient lisibles) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | **à générer une seule fois** | clés des notifications du téléphone, voir section 8 ter |
| `VAPID_SUBJECT` | à saisir | `mailto:` suivi d'une adresse de contact, ou l'URL de l'instance |
| `MAIL_SCHEME` | optionnelle | vide pour le port 587 (STARTTLS) ; `smtps` si vous passez au port 465 |

**`APP_KEY`** : générez-la une fois, hors du serveur (`echo "base64:$(openssl rand -base64 32)"`), collez-la dans Coolify et **conservez-la ailleurs que sur le VPS**. Elle ne doit jamais être régénérée au build ni au démarrage : la changer invalide les sessions et les données chiffrées.

**`DB_PASSWORD`** : PostgreSQL ne lit ce mot de passe qu'à l'initialisation du volume. Modifier la variable plus tard **ne change pas** le mot de passe d'un volume existant (il faut alors `ALTER USER`, puis la nouvelle valeur dans Coolify).

Créez une boîte (ou un alias avec identifiants SMTP dédiés) chez votre fournisseur de messagerie ; l'authentification SMTP se fait en général avec l'adresse complète. Après le premier déploiement, testez une réinitialisation de mot de passe réelle ; la fonction n'est considérée opérationnelle qu'après cet essai.

## 4. `TRUSTED_PROXIES`

Par défaut, le Compose fait confiance aux plages privées Docker (`10.0.0.0/8,172.16.0.0/12,192.168.0.0/16`) : le proxy Coolify termine le TLS et transmet en HTTP, et l'application doit lire son en-tête `X-Forwarded-Proto` pour générer des URL HTTPS (sinon les assets sont bloqués en contenu mixte). Comme aucun port n'est publié, seuls les conteneurs des réseaux Docker du VPS peuvent joindre l'application.

Pour resserrer (facultatif), relevez le sous-réseau du réseau Docker de l'application et saisissez-le dans `TRUSTED_PROXIES` (valeurs séparées par des virgules) :

```sh
docker network ls --format '{{.Name}}' | grep <uuid-de-l-application>
docker network inspect <réseau> --format '{{range .IPAM.Config}}{{.Subnet}}{{end}}'
```

Seuls le schéma, l'IP cliente et le port transmis sont pris en compte ; `X-Forwarded-Host` est ignoré. Une variable vide désactive toute confiance (à éviter derrière Coolify).

## 5. Vérifications après déploiement

- `https://suivia.example.com/up` répond 200 ; la page de connexion s'affiche, sans erreur dans la console du navigateur.
- Les deux services sont *healthy* dans Coolify.
- `ss -tlnp` sur le VPS : aucun port 8080 ni 5432 à l'écoute côté hôte.

## 6. Créer le compte administrateur Admin

Dans *Terminal* du service `app` (Coolify). **Vérifiez d'abord la base cible** : une commande sur un compte homonyme le promeut administrateur.

```sh
php artisan tinker --execute='echo App\Models\User::query()->pluck("email")->implode(", ");'
php artisan app:create-admin admin@example.com --name=Admin
```

Le mot de passe est demandé de façon **masquée** (12 caractères minimum, majuscules, minuscules, chiffres, symboles). N'utilisez pas `--password` : il resterait dans l'historique. Le compte est créé administrateur, e-mail vérifié ; connectez-vous ensuite sur `https://suivia.example.com`. Le budget calorique se définit dans l'application après connexion.

## 7. Importer l'historique du tableur

L'import couvre le journal alimentaire et le carnet d'aliments (pas le poids, le budget ni le transit). Il est atomique et idempotent. Le classeur ne transite jamais par HTTP ni par Git.

1. Sur votre poste : `scp docs/Suivi-repas.xlsx <utilisateur>@<vps>:~/import/` (créez `~/import` en `chmod 700`), puis `chmod 644 ~/import/Suivi-repas.xlsx`.
2. Identifiez le conteneur `app` du projet (sans nom fixe) :

   ```sh
   docker ps --filter label=com.docker.compose.service=app --format '{{.Names}}\t{{.Image}}\t{{.Status}}'
   ```

   Choisissez celui qui porte l'identifiant de votre application Coolify.
3. Créez le dossier **en tant qu'utilisateur app** puis copiez le fichier :

   ```sh
   docker exec <conteneur-app> mkdir -p /tmp/suivia-import
   docker cp ~/import/Suivi-repas.xlsx <conteneur-app>:/tmp/suivia-import/
   docker exec <conteneur-app> ls -l /tmp/suivia-import
   ```

4. Dans le terminal du service `app` :

   ```sh
   php artisan diet:import-spreadsheet /tmp/suivia-import/Suivi-repas.xlsx --user=admin@example.com --dry-run
   ```

   Lisez le rapport avant d'aller plus loin. Résultat de la simulation locale sur le vrai classeur (compte jetable, aucune écriture) : **10 000 lignes lues** dont 8 967 lignes de remplissage sans nom (écartées normalement), **1 031 importables**, 320 aliments créés, 2 lignes réellement écartées (une quantité absente, une densité hors 0–900 kcal/100 g) : soit les 1 033 lignes attendues. Un écart notable avec ces chiffres est à comprendre avant l'import réel, pas à forcer.
5. Import réel, puis relance pour vérifier l'idempotence (« Importées : 0 », « Déjà présentes : 1031 ») :

   ```sh
   php artisan diet:import-spreadsheet /tmp/suivia-import/Suivi-repas.xlsx --user=admin@example.com
   php artisan diet:import-spreadsheet /tmp/suivia-import/Suivi-repas.xlsx --user=admin@example.com
   ```

6. Après succès, supprimez les copies :

   ```sh
   docker exec -u root <conteneur-app> rm -rf /tmp/suivia-import
   rm -rf ~/import
   ```

   L'original reste sur votre poste.

## 8. Redéploiement, rollback, secours

- **Redéploiement** : *Deploy* dans Coolify. Au démarrage, l'entrypoint met en cache la config, lance `migrate --force`, puis sert. Une erreur (variable manquante, migration en échec) fait quitter le conteneur ; avec `restart: unless-stopped` il redémarre en boucle (la migration est rejouée à chaque essai) et l'erreur reste visible dans ses logs. Le déploiement échoue alors dans Coolify : surveillez-le. Une seule instance `app` : ne pas passer à plusieurs réplicas sans sortir les migrations du démarrage.
- **Rollback du code** : redéployer un commit antérieur. **Aucune migration n'est annulée automatiquement** : si le commit visé précède une migration déjà appliquée, écrire une migration corrective (il n'y a pas de sauvegarde à restaurer).
- **Recréer le conteneur ou changer une variable** ne touche ni le volume `postgres-data` ni `APP_KEY` ; ne jamais supprimer le volume `postgres-data` depuis Coolify : **il n'existe aucune sauvegarde** (choix assumé, VPS à stockage réduit). En cas de besoin ponctuel : `pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB" > /tmp/suivia.dump` dans le terminal du service `postgres`, puis copie hors du VPS. L'historique du tableur reste réimportable.
- **Secours** : logs du service (stderr JSON/Laravel), `/up` (503 si la base ne répond pas), terminal `app` pour `php artisan`, terminal `postgres` pour `psql`.

## 8 bis. Avant de déployer la fonction « scan et repas »

Elle ajoute trois migrations (repas fixes, nutriments élargis et marque/code-barres, objectifs) exécutées automatiquement au démarrage. Aucune donnée n'est supprimée (testé sur 2 400 entrées synthétiques) et le libellé d'origine des entrées est conservé, mais **il n'y a pas de sauvegarde automatique** : faites un `pg_dump` manuel (section 8) avant ce déploiement. Les entrées existantes sont rangées dans les cinq repas d'après leur libellé (« Déjeuner », « Goûter »… ; tout le reste dans « Autre »).

## 8 ter. Traitements, rappels et notifications

Le module « Traitements » ajoute un service **`scheduler`** au Compose (même image que `app`, commande `php artisan schedule:work`, sans port ni healthcheck). Il envoie les rappels de prise chaque minute et prépare les prises de la nuit ; **il doit tourner** (*Running* dans Coolify), sinon aucun rappel n'est envoyé. Il démarre après `app`, donc après les migrations (trois nouvelles : traitements, notifications, abonnements push).

Notifications sur l'écran du téléphone (Web Push, sans service tiers) :

1. Générez les clés une seule fois, hors du serveur : `php artisan webpush:vapid --show` (en local, Sail). Collez `VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY` dans Coolify et **conservez-les ailleurs que sur le VPS** : les changer désabonne tous les appareils.
2. Déployez, puis sur le téléphone : ouvrez `https://suivia.example.com`, menu de Chrome → *Installer l'application*, ouvrez Suivia depuis son icône, *Paramètres → Notifications → Activer sur cet appareil*, autorisez, puis *Envoyer une notification d'essai*.
3. Sans installation ou si la permission est refusée, seule la cloche dans l'application fonctionne. Sur iPhone, l'installation sur l'écran d'accueil est obligatoire.

Le texte du rappel contient le nom du médicament ; l'option *Masquer le nom des médicaments* (Paramètres → Notifications) le remplace par « Vous avez une prise à effectuer » sur l'écran verrouillé. Un rappel part une seule fois, jamais répété, et n'est plus envoyé s'il a plus de 6 heures de retard (planificateur arrêté).

## 9. Limites connues

- Aucune sauvegarde automatique : la perte du volume `postgres-data` ou du VPS fait perdre les saisies postérieures à l'import du tableur.
- Le SMTP et l'accès Coolify restent à configurer côté serveur.
- Images testées localement : `dunglas/frankenphp:1-php8.4-bookworm` (FrankenPHP 1.13.1, PHP 8.4.26, digest `sha256:14007e62…8b07`), `node:24-bookworm-slim` (`sha256:a5f4366e…`), `composer:2` (`sha256:af98f42d…`), `postgres:18-bookworm` (`sha256:afc7e2d4…`).

## Ce qui a été vérifié localement

`bash scripts/check-production.sh all` (projet Docker jetable, secrets synthétiques) : Compose valide sans port public, image non root sans outil de build ni fichier privé, migrations et persistance après recréation de l'app, démarrage refusé sans `APP_KEY`, `/up` en 503 sans base puis reprise, création de comptes, dry-run, import ciblé idempotent et isolation entre comptes. `bash scripts/check-production.sh dryrun <classeur.xlsx>` rejoue la simulation sur un classeur réel en n'affichant que des compteurs.

Contrôle navigateur (Chromium headless sur l'image de production, port loopback en HTTP) : la page `/login` se charge sous la CSP stricte, React s'initialise, polices et scripts viennent de l'application, **aucune requête externe, aucune erreur console ni violation CSP**. Limite : la simulation est en HTTP ; le cookie de session `Secure` et la reconnaissance HTTPS derrière le proxy ne sont couverts que par les tests PHP (`tests/Feature/Production`), pas par une connexion complète réelle.

Caméra et lecture du tableau nutritionnel : `Permissions-Policy` autorise `camera=(self)` ; la CSP ajoute seulement `'wasm-unsafe-eval'` et `worker-src 'self'`. La lecture utilise PaddleOCR (modèles ONNX, onnxruntime-web en un seul fil) dans un Web Worker : les modèles (≈ 10 Mo, révision Hugging Face épinglée et SHA-256 vérifié au build par `scripts/fetch-ocr-models.mjs`) et les fichiers WebAssembly (≈ 11 Mo) sont servis par l'application sous `/ocr/models/<empreinte>/` et `/ocr/ort-<version>/`, avec un cache de longue durée (les noms changent quand le contenu change). Au premier scan, le téléphone les télécharge une fois ; ensuite ils viennent du cache. Aucun CDN, et les photos ne quittent jamais le navigateur. Si WebAssembly est indisponible, un message invite à saisir à la main.

Suite de référence : `composer ci:check` (plus de 870 tests Pest et 200 tests Vitest), `npm run build`, `npm run check:contrast`, `node scripts/check-date-only.mjs`, `composer audit` et `npm audit --audit-level=high` sans erreur.
