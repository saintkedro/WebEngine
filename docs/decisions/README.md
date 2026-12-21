# Architecture decision records

Short records of decisions made during implementation, especially where the
implementation differs from the approved planning documents. Each record states
the context, the decision, and its consequences.

| ADR | Title | Status |
|-----|-------|--------|
| [0001](0001-phase-1-stack-and-tooling.md) | Phase 1 stack and tooling | Accepted |
| [0002](0002-database-tests-with-pglite.md) | Database tests with PGlite and a Supabase shim | Accepted |
| [0003](0003-row-level-security-model.md) | Row Level Security model and privilege hardening | Accepted |
| [0004](0004-server-data-access-and-staff-mfa.md) | Server data access with actor context, and staff MFA in the database | Accepted |
| [0005](0005-host-routing-with-proxy.md) | Host-based routing with the Next.js proxy | Accepted |
| [0006](0006-phase-1-schema-scope.md) | Phase 1 schema scope and deviations from doc 04 | Accepted |
| [0007](0007-phase-2-theme-system.md) | Phase 2 theme system: content model, renderer, preview and switching | Accepted |
| [0008](0008-supabase-connection-and-api-grants.md) | Connecting to Supabase: migration runner, explicit API-role grants, JSON parameters | Accepted |
| [0009](0009-product-direction-and-delivery-workflow.md) | Product direction and delivery workflow baseline | Accepted |

ADR-0009 is the product and architecture baseline. It amends the surface roles in ADR-0005 and
adds notes to ADR-0007, and it supersedes parts of planning docs 01, 02, 05, 09, 10, 11, 12, 14,
18 and 20 (listed in its section 16).
