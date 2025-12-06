# Cron Jobs Configuration

This guide explains the automatic syncing cron jobs configured in the Hayya Backend.

## Overview

The application includes scheduled tasks that automatically sync data from the Vista API:
- **Movies Sync**: Every 10 minutes
- **Schedules Sync**: Every 30 minutes

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Cron Jobs Configuration
CRON_ENABLED=true                    # Enable/disable cron jobs (default: true)
CRON_MOVIE_SYNC_INTERVAL=*/10 * * * *  # Movies sync interval (default: every 10 minutes)
CRON_SCHEDULE_SYNC_INTERVAL=*/30 * * * * # Schedules sync interval (default: every 30 minutes)
CRON_TIMEZONE=UTC                    # Timezone for cron jobs (default: UTC)
CRON_RUN_ON_STARTUP=false            # Run sync on application startup (default: false)
```

### Default Values

- **Movies Sync**: `*/10 * * * *` (every 10 minutes)
- **Schedules Sync**: `*/30 * * * *` (every 30 minutes)
- **Timezone**: `UTC`
- **Run on Startup**: `false` (disabled by default)

## Cron Expression Format

Cron expressions use the standard format:
```
* * * * *
│ │ │ │ │
│ │ │ │ └─── Day of week (0-7, where 0 and 7 are Sunday)
│ │ │ └───── Month (1-12)
│ │ └─────── Day of month (1-31)
│ └───────── Hour (0-23)
└─────────── Minute (0-59)
```

### Common Examples

- `*/10 * * * *` - Every 10 minutes
- `*/30 * * * *` - Every 30 minutes
- `0 * * * *` - Every hour (at minute 0)
- `0 */2 * * *` - Every 2 hours
- `0 0 * * *` - Every day at midnight
- `0 0 * * 0` - Every Sunday at midnight
- `0 9 * * 1-5` - Every weekday at 9 AM

## How It Works

### Movies Sync

The movies sync cron job:
1. Fetches all films from Vista API
2. Maps Vista Films to your Movies model
3. Creates new movies or updates existing ones (matched by `externalId`)
4. Logs the results (total, created, updated, errors)

**Schedule**: Every 10 minutes

### Schedules Sync

The schedules sync cron job:
1. Gets all cinemas from your database
2. For each cinema, fetches sessions from Vista API
3. Maps Vista Sessions to your Schedules model
4. Links sessions to existing Movies and Cinemas
5. Creates new schedules or updates existing ones
6. Logs the results

**Schedule**: Every 30 minutes

**Note**: Schedules sync requires:
- Movies to be synced first (sessions reference movies)
- Cinemas to exist in your database

## Monitoring

### Health Check Endpoint

Check cron job status via the health endpoint:

```bash
GET /api/health
```

Response includes cron job status:
```json
{
  "status": "healthy",
  "services": {
    "cron": {
      "enabled": true,
      "movies": {
        "running": true,
        "expression": "*/10 * * * *"
      },
      "schedules": {
        "running": true,
        "expression": "*/30 * * * *"
      }
    }
  }
}
```

### Logs

All cron job activities are logged:
- Start of sync operations
- Completion with statistics
- Errors and failures

Check your logs to monitor cron job execution:
```bash
# View logs
tail -f logs/app.log

# Or if using npm run dev
# Logs will appear in console
```

## Disabling Cron Jobs

### Temporarily Disable

Set in `.env`:
```env
CRON_ENABLED=false
```

### Permanently Disable

Remove or comment out the cron job startup in `src/hooks/startup.hook.ts`:
```typescript
// if (config.cron.enabled) {
//   logger.info('Starting cron jobs...');
//   startCronJobs();
// }
```

## Manual Sync

You can still manually trigger syncs via API endpoints:

### Sync Movies
```bash
POST /api/movies/vista-sync
```

### Sync Schedules
```bash
POST /api/schedules/vista-sync
Body: { "cinemaId": "0030" }
```

## Troubleshooting

### Cron Jobs Not Running

1. **Check if enabled**:
   ```bash
   GET /api/health
   # Check services.cron.enabled
   ```

2. **Check logs**:
   ```bash
   grep "cron" logs/app.log
   ```

3. **Verify configuration**:
   - Check `.env` file has `CRON_ENABLED=true`
   - Verify cron expressions are valid

### Sync Failures

1. **Check Vista API connection**:
   - Verify `VISTA_API_BASE_URL` and `VISTA_API_TOKEN` are correct
   - Test connection manually via API endpoint

2. **Check database**:
   - Ensure database is accessible
   - Verify movies/cinemas exist before syncing schedules

3. **Review error logs**:
   - Check for specific error messages
   - Verify data mapping is correct

### Performance Issues

If syncs are taking too long:
1. **Reduce sync frequency**:
   ```env
   CRON_MOVIE_SYNC_INTERVAL=*/30 * * * *  # Every 30 minutes instead of 10
   CRON_SCHEDULE_SYNC_INTERVAL=0 * * * *   # Every hour instead of 30 minutes
   ```

2. **Filter syncs**:
   - Modify cron helper to sync only specific cinemas
   - Add date filters for schedules

## Customization

### Change Sync Intervals

Update `.env`:
```env
CRON_MOVIE_SYNC_INTERVAL=*/5 * * * *   # Every 5 minutes
CRON_SCHEDULE_SYNC_INTERVAL=*/15 * * * * # Every 15 minutes
```

### Run on Startup

Enable initial sync when application starts:
```env
CRON_RUN_ON_STARTUP=true
```

This will run both syncs 10 seconds after application startup.

### Custom Timezone

Set timezone for cron jobs:
```env
CRON_TIMEZONE=America/New_York
```

## Best Practices

1. **Monitor regularly**: Check health endpoint and logs
2. **Start with longer intervals**: Begin with less frequent syncs, then optimize
3. **Handle errors gracefully**: Cron jobs continue even if individual items fail
4. **Use transactions**: All syncs use database transactions for consistency
5. **Log everything**: All operations are logged for debugging

## API Reference

### Cron Helper Functions

```typescript
import { startCronJobs, stopCronJobs, getCronJobStatus } from './helpers/cron.helper';

// Start cron jobs
startCronJobs();

// Stop cron jobs
stopCronJobs();

// Get status
const status = getCronJobStatus();
```

