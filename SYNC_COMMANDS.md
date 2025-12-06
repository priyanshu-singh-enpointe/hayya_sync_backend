# Sync Commands

This document explains how to sync data from different sources using the unified sync script.

## Available Commands

### Single Source Sync

Sync data from a specific source:

```bash
# Sync from Vista API
npm run vista

# Sync from Bridze API
npm run bridze

# Sync from Show Bizz API
npm run showbizz
```

### Sync All Sources

Sync data from all sources (Vista, Bridze, Show Bizz) sequentially:

```bash
npm run hayya
```

### Generic Sync Command

You can also use the generic sync command with a data source parameter:

```bash
# Using tsx directly
tsx src/scripts/sync.ts VISTA
tsx src/scripts/sync.ts BRIDZE
tsx src/scripts/sync.ts SHOW_BIZZ
tsx src/scripts/sync.ts ALL

# Or using environment variable
DATA_SOURCE=VISTA tsx src/scripts/sync.ts
```

## What Gets Synced

Each sync command will sync the following data types in order:

1. **Movies** - All films/movies from the source
2. **Cinemas** - All cinema locations from the source
3. **Sessions** - All showtimes/sessions from the source

## Data Source Identification

All synced data is tagged with a `data_source` field:
- `VISTA` - Data from Vista API
- `BRIDZE` - Data from Bridze API
- `SHOW_BIZZ` - Data from Show Bizz API

This allows the same external ID to exist from different sources without conflicts.

## Output

The sync script provides detailed logging:
- Start/end times
- Total records processed
- Created records count
- Updated records count
- Error count and details

Example output:
```
========================================
Starting full sync from VISTA
========================================
Starting movies sync from VISTA...
Movies sync from VISTA completed { total: 150, created: 10, updated: 140, errors: 0 }
Starting cinemas sync from VISTA...
Cinemas sync from VISTA completed { total: 25, created: 2, updated: 23, errors: 0 }
Starting sessions sync from VISTA...
Sessions sync from VISTA completed { total: 25, created: 500, updated: 1200, errors: 0 }
========================================
Full sync from VISTA completed in 45.23s
========================================
```

## Error Handling

If errors occur during sync:
- Errors are logged with details
- The sync continues for other records
- A summary of errors is shown at the end
- The script exits with code 1 if critical errors occur

## Usage in Production

For production environments, you can:

1. **Run as cron job:**
   ```bash
   # Add to crontab
   0 */6 * * * cd /path/to/project && npm run vista
   ```

2. **Run as scheduled task:**
   ```bash
   # Using systemd timer or similar
   ```

3. **Run manually when needed:**
   ```bash
   npm run hayya  # Sync all sources
   ```

## Notes

- The sync script automatically disconnects from the database after completion
- All syncs use transactions for data integrity
- Existing records are updated, new records are created
- Records are matched by `external_id` + `data_source` combination

