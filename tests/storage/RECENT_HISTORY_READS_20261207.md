# Recent coin history in change reads (2026-12-07)

## Why

Classes on 11-23, 11-24, 11-30 and 12-07 stalled with 8-second database timeouts. The database graphs showed
swap growing and IOwait near 100% while CPU stayed low. In production (12-07):

- `storage_load_scope` turns every ledger row of each history student into JSON. `wallet_ledger` had 13,703 rows,
  10 MB of JSON, about 643 rows and 450 KB per student.
- The student change read (`storage_load_scope_changes`) and the teacher change read
  (`storage_load_teacher_changes_v2`) then kept only the last 14 days, 2,384 rows (17%), by unpacking that JSON again
  in `storage_recent_history_rows`. That step spilled to temporary files.
- `pg_stat_database.temp_bytes` was 207 GB.

## Change

`supabase/storage_recent_history_reads.sql`

- Adds `storage_load_scope_recent_history(p_scope, p_history_since)`: the production body of `storage_load_scope`
  (md5 `8989e478b4e372f8d47aedeac36ec4f7`) with two changes. It reads only ledger rows since the window, and it
  builds the five history fields the reads send.
- The two change reads call it in place of `storage_load_scope` plus `storage_recent_history_rows`.
- Adds the index `wallet_ledger_student_created (student_number, created_at)`.
- Checks the production bodies by md5 first and stops on any other version. Applying it again changes nothing.
- `storage_load_scope` is unchanged, so commands still read their student's full ledger.
- No server or browser code changes. The responses carry the same rows. History rows may come in another order;
  the browser orders history by `sort_order` (`src/lib/storageV2Codec.ts`).

## Local measurement

`LC_ALL=C node --import tsx tests/storage/recentHistoryReadsBenchmark.ts`, PostgreSQL with `shared_buffers=128MB`,
`work_mem=2MB`. Synthetic ledger: 14,789 rows, 23 students, 1,191 bytes of JSON a row (production: 803), 17% in the
last 14 days. Median of 30 runs after 3 warm-up runs.

| Read | Before | After | Response |
|---|---:|---:|---:|
| Student first read (1 student) | 4.8 ms | 1.8 ms | 103 KB, same |
| Student read after a balance change | 4.8 ms | 1.9 ms | 103 KB, same |
| Teacher read after 23 balance changes | 115.2 ms | 18.5 ms | 2,337 KB, same |
| Temporary files over all 99 reads | 688.1 MB | 0 MB | |

Building the index wrote one 0.4 MB temporary file. Production memory and swap were not measured; that needs the
next class's graphs.

## Apply and roll back

1. After class, run `supabase/storage_recent_history_reads.sql` in the production SQL editor. It needs no deploy.
2. Roll back with `supabase/storage_recent_history_reads_rollback.sql`. It restores both read bodies to the md5s above
   and drops the function and the index.

`tests/storage/recentHistoryReads.integration.test.ts` checks the same responses (history compared as sets) before
and after, re-applying, permissions and the rollback.

## Production (applied 2026-12-07 10:11 KST)

- Before: function bodies matched the md5s above. After: `storage_load_scope` unchanged, index created, the new
  function not executable by anon, authenticated or service_role.
- Old and new reads compared in production for student 5 (118 recent rows) and all 23 students (2,212 rows): same
  rows and same other fields; the history order differed.
- `EXPLAIN ANALYZE` of the teacher read after 23 balance changes (including the first read that builds its manifest):
  1,432.7 ms with 1,535 temporary blocks (12 MB) written, then 357.6 ms with none.
- The live teacher reads in the next minute all answered 200; no application errors.
