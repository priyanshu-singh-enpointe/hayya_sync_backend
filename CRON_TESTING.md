# Cron Jobs Testing Guide

This guide explains how to test cron jobs with 1-minute intervals and timezone configuration.

## Quick Setup for Testing

### 1. Update Environment Variables

Add to your `.env` file:

```env
# Cron Jobs Configuration (Testing Mode - 1 minute intervals)
CRON_ENABLED=true
CRON_MOVIE_SYNC_INTERVAL=*/1 * * * *
CRON_SCHEDULE_SYNC_INTERVAL=*/1 * * * *
CRON_TIMEZONE=UTC
CRON_RUN_ON_STARTUP=false
```

### 2. Set Timezone

You can set timezone in two ways:

**Option 1: Using CRON_TIMEZONE**
```env
CRON_TIMEZONE=Asia/Dubai
```

**Option 2: Using TZ (system timezone)**
```env
TZ=Asia/Dubai
```

The system will use `CRON_TIMEZONE` if set, otherwise fall back to `TZ`, and finally default to `UTC`.

### 3. Common Timezones

```env
# Middle East
CRON_TIMEZONE=Asia/Dubai
CRON_TIMEZONE=Asia/Kuwait
CRON_TIMEZONE=Asia/Riyadh

# UTC
CRON_TIMEZONE=UTC

# US Timezones
CRON_TIMEZONE=America/New_York
CRON_TIMEZONE=America/Los_Angeles

# Europe
CRON_TIMEZONE=Europe/London
CRON_TIMEZONE=Europe/Paris
```

## Testing

### 1. Start the Application

```bash
npm run dev
```

You should see logs like:
```
Movies sync cron job started: */1 * * * * (every 1 minute) { timezone: 'UTC' }
Schedules sync cron job started: */1 * * * * (every 1 minute) { timezone: 'UTC' }
```

### 2. Monitor Logs

Watch for sync operations every minute:

```bash
# In another terminal
tail -f logs/app.log | grep -E "(sync|Sync|cron)"
```

Or if using `npm run dev`, watch the console output.

### 3. Check Health Endpoint

```bash
curl http://localhost:3000/api/health
```

Response will include cron status:
```json
{
  "services": {
    "cron": {
      "enabled": true,
      "timezone": "UTC",
      "movies": {
        "running": true,
        "expression": "*/1 * * * *"
      },
      "schedules": {
        "running": true,
        "expression": "*/1 * * * *"
      }
    }
  }
}
```

### 4. Verify Sync Operations

After 1-2 minutes, check logs for:
- "Starting scheduled movies sync from Vista API..."
- "Scheduled movies sync completed"
- "Starting scheduled schedules sync from Vista API..."
- "Scheduled schedules sync completed"

## Expected Behavior

### Every 1 Minute

- **Movies Sync**: Fetches films from Vista API and syncs to database
- **Schedules Sync**: Fetches sessions from Vista API and syncs to database

### Log Output Example

```
[INFO] Starting scheduled movies sync from Vista API...
[INFO] Found 25 films in Vista API
[INFO] Scheduled movies sync completed { total: 25, created: 5, updated: 20, errors: 0 }
[INFO] Starting scheduled schedules sync from Vista API...
[INFO] Scheduled schedules sync completed { cinemas: 3, totalCreated: 15, totalUpdated: 10, totalErrors: 0 }
```

## Troubleshooting

### Cron Jobs Not Running

1. **Check if enabled**:
   ```bash
   curl http://localhost:3000/api/health | jq .services.cron.enabled
   ```

2. **Check logs**:
   ```bash
   grep "cron" logs/app.log
   ```

3. **Verify environment variables**:
   ```bash
   cat .env | grep CRON
   ```

### Timezone Issues

1. **Verify timezone is set**:
   ```bash
   curl http://localhost:3000/api/health | jq .services.cron.timezone
   ```

2. **Check valid timezone**:
   - Use IANA timezone database names (e.g., `Asia/Dubai`, not `GMT+4`)
   - List of valid timezones: https://en.wikipedia.org/wiki/List_of_tz_database_time_zones

3. **Test timezone**:
   ```bash
   # Set timezone in .env
   CRON_TIMEZONE=Asia/Dubai
   
   # Restart application
   npm run dev
   
   # Check health endpoint
   curl http://localhost:3000/api/health | jq .services.cron
   ```

### Sync Not Working

1. **Check Vista API connection**:
   ```bash
   # Test manually
   curl -X POST "http://localhost:3000/api/movies/vista-sync"
   ```

2. **Check database**:
   - Ensure database is running
   - Verify connection string in `.env`

3. **Check API credentials**:
   ```bash
   cat .env | grep VISTA_API
   ```

## Production Settings

After testing, update to production intervals:

```env
# Production intervals
CRON_MOVIE_SYNC_INTERVAL=*/10 * * * *    # Every 10 minutes
CRON_SCHEDULE_SYNC_INTERVAL=*/30 * * * * # Every 30 minutes
CRON_TIMEZONE=Asia/Dubai                  # Your timezone
```

## Disable Testing Mode

To disable 1-minute syncs:

```env
CRON_ENABLED=false
```

Or set longer intervals:
```env
CRON_MOVIE_SYNC_INTERVAL=*/10 * * * *
CRON_SCHEDULE_SYNC_INTERVAL=*/30 * * * *
```

## Quick Test Commands

```bash
# Check cron status
curl http://localhost:3000/api/health | jq .services.cron

# Watch logs in real-time
tail -f logs/app.log | grep -i sync

# Test manual sync
curl -X POST "http://localhost:3000/api/movies/vista-sync"
curl -X POST "http://localhost:3000/api/schedules/vista-sync" \
  -H "Content-Type: application/json" \
  -d '{"cinemaId": "0030"}'
```

## Notes

- **1-minute intervals are for testing only** - Don't use in production
- **Timezone affects when cron jobs run** - Set according to your location
- **Logs show all sync operations** - Monitor for errors
- **Health endpoint shows status** - Use for monitoring

