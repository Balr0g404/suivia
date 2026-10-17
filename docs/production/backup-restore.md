# Sauvegardes et restauration PostgreSQL

## Ce qui est en place

Le service `backup` du Compose de production (`docker-compose.prod.yml`) :

- lance un `pg_dump` (format custom, sans propriétaire ni ACL) **au démarrage**, puis toutes les `BACKUP_INTERVAL_SECONDS` (86400 s par défaut) ;
- écrit d'abord un fichier temporaire, vérifie qu'il est lisible (`pg_restore --list`), puis le renomme en `mydiet-AAAAMMJJ-HHMMSS+ZZZZ.XXXXXX.dump` (heure Europe/Paris) ;
- ne supprime les anciens dumps (`BACKUP_RETENTION_DAYS`, 14 jours par défaut) qu'**après** une sauvegarde réussie, et uniquement les fichiers `mydiet-*.dump` ;
- devient *unhealthy* si la dernière réussite a plus de 27 h ; un échec est visible dans les logs du service (stderr), sans mot de passe ni contenu.

Les dumps sont dans le volume Docker `backups` (`/backups`, mode 0700), distinct du volume `postgres-data`.

> **Limite importante** : ces dumps vivent sur le même VPS. Ils protègent d'une erreur applicative ou de la perte du volume PostgreSQL, **pas** de la perte du serveur. Copiez-les régulièrement hors du VPS (SCP, S3… à choisir) et conservez `APP_KEY` et les identifiants **séparément** du serveur : sans `APP_KEY`, les cookies chiffrés sont invalidés.

## Sauvegarde manuelle

Dans le terminal du service `backup` (Coolify) :

```sh
/usr/local/bin/backup.sh once
ls -lt /backups
```

## Restauration (jamais automatique, toujours en base neuve d'abord)

1. **Couper les écritures** : arrêter le service `app` dans Coolify (le site est alors indisponible).
2. **Sauvegarde de secours** : `backup.sh once` dans le service `backup`.
3. Choisir le dump (`ls -lt /backups`), vérifier : `pg_restore --list /backups/<fichier>.dump > /dev/null`.
4. Créer une **base neuve** (jamais `DROP` sur la base réelle) depuis le terminal du service `postgres` :

   ```sh
   psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c 'create database mydiet_restore'
   ```

5. Restaurer depuis le service `backup` (variables `PG*` déjà définies) :

   ```sh
   pg_restore --exit-on-error --no-owner --no-acl -d mydiet_restore /backups/<fichier>.dump
   ```

   Une erreur arrête la restauration : un dump tronqué échoue.
6. **Vérifier** dans `mydiet_restore` : comptes, nombre d'entrées de journal par compte, table `migrations`.
7. **Basculer manuellement** : renommer l'ancienne base puis la nouvelle (`alter database ... rename to ...`, sans connexion ouverte), ou pointer `DB_DATABASE` vers `mydiet_restore` dans Coolify (le service `backup` suit la même variable).
8. Redémarrer `app`, contrôler `/up`, se connecter. Conserver l'ancienne base jusqu'à validation, puis la supprimer à la main.

## Vérification automatisée

`bash scripts/check-production.sh backup` rejoue, avec des données synthétiques dans un projet Docker jetable : dump, restauration en base neuve (comptes, relations, migrations), dump tronqué refusé, échec sans effet sur les dumps existants, rétention, santé.
