# Docker Setup Guide

This guide explains how to set up MySQL database and phpMyAdmin using Docker for the Hayya Backend project.

## Prerequisites

- Docker installed on your system
- Docker Compose installed (usually comes with Docker Desktop)

## Quick Start

1. **Start Docker services:**

```bash
docker-compose up -d
```

This will start:
- MySQL 8.0 database on port `3306`
- phpMyAdmin on port `8080`

2. **Update your `.env` file:**

```env
DATABASE_URL=mysql://hayya_user:hayya_password@localhost:3306/hayya_db
```

3. **Run Prisma migrations:**

```bash
npm run prisma:migrate
```

4. **Generate Prisma Client:**

```bash
npm run prisma:generate
```

5. **Seed the database (optional):**

```bash
npm run prisma:seed
```

## Accessing Services

### MySQL Database
- **Host:** `localhost`
- **Port:** `3306`
- **Database:** `hayya_db`
- **Username:** `hayya_user`
- **Password:** `hayya_password`
- **Root Password:** `root`

### phpMyAdmin
- **URL:** http://localhost:8080
- **Server:** `mysql` (or `localhost:3306`)
- **Username:** `hayya_user`
- **Password:** `hayya_password`

## Docker Commands

### Start services
```bash
docker-compose up -d
```

### Stop services
```bash
docker-compose down
```

### View logs
```bash
docker-compose logs -f
```

### Stop and remove volumes (⚠️ This will delete all data)
```bash
docker-compose down -v
```

### Restart services
```bash
docker-compose restart
```

## Database Configuration

The Docker setup includes:

- **MySQL 8.0** - Latest stable MySQL version
- **Persistent storage** - Data is stored in a Docker volume (`mysql_data`)
- **Health checks** - Ensures MySQL is ready before phpMyAdmin starts
- **Auto-restart** - Services restart automatically if they crash

## Environment Variables

The following environment variables are configured in `docker-compose.yml`:

- `MYSQL_ROOT_PASSWORD`: `root`
- `MYSQL_DATABASE`: `hayya_db`
- `MYSQL_USER`: `hayya_user`
- `MYSQL_PASSWORD`: `hayya_password`

## Troubleshooting

### Port already in use
If port 3306 or 8080 is already in use, you can change them in `docker-compose.yml`:

```yaml
ports:
  - "3307:3306"  # Change 3306 to 3307
```

### Database connection issues
1. Make sure Docker containers are running: `docker-compose ps`
2. Check MySQL logs: `docker-compose logs mysql`
3. Verify DATABASE_URL in your `.env` file matches the Docker configuration

### Reset database
To completely reset the database:

```bash
docker-compose down -v
docker-compose up -d
npm run prisma:migrate
npm run prisma:seed
```

## Production Considerations

⚠️ **Important:** This Docker setup is for **development only**. For production:

1. Change all default passwords
2. Use environment variables for sensitive data
3. Configure proper MySQL security settings
4. Use a managed database service (AWS RDS, Google Cloud SQL, etc.)
5. Set up proper backup strategies
6. Configure firewall rules
7. Use SSL/TLS for database connections

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [MySQL Docker Image](https://hub.docker.com/_/mysql)
- [phpMyAdmin Docker Image](https://hub.docker.com/r/phpmyadmin/phpmyadmin)
- [Prisma MySQL Guide](https://www.prisma.io/docs/concepts/database-connectors/mysql)

