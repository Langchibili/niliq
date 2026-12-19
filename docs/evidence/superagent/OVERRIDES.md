# Resource and workflow overrides

### 2026-12-17 | W1-20261217-091032
- Rule overridden: local `howtoai.md` machine resource pause only; no other safety constraint or access restriction is waived.
- Reason: the Director's CLEARED fast-mode directive authorized resuming W1 and explicitly instructed bypassing the prior CPU false pause.
- Live telemetry reported by Director: RAM 74.4%, CPU 0%, disk 87.7% (all below the 90% ceiling).
- Scope: run the frontend production build; if successful, production-only server and W1 browser checks on port 3014. No development server, backend, database, secrets, packages or lockfiles.
