# Fresh Lovable Cloud rehearsal

Run locally from the root of the original Next.js repository with Docker running.

```sh
bash tools/lovable/check.sh "$PWD"
```

This starts a disposable PostgreSQL 17 instance with no network, simulates the minimum auth context, installs the six missing tables, runs the seven app migrations in order, and tests signup, ownership, billing protection, meal reservations and list writes. The container is removed on exit. No hosted credentials are used.

- Keep this folder outside automatic migrations. Never apply local.sql or smoke.sql to a hosted project.
- For a fresh target, inventory existing objects and extensions first. Review bootstrap.sql, the seven application migrations and profile.sql in that order. Resolve any managed auth triggers or policies before staging. Use the target project's migration history and version convention. Do not overwrite platform configuration.
- Before enabling paid features, replace the legacy price mappings and unlimited assumptions for new users, reconcile real subscriptions separately and validate service-only grants. Do not deploy the old checkout configuration by default.
- For legacy data, restore any dump to an isolated instance first. Keep secrets, exports, support logs and mapping files outside Git. Validate ownership before importing. Never replay an old database dump over the new service.
