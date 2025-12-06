/**
 * Prisma Seed File
 * 
 * Seeds the database with initial data for development and testing.
 * 
 * Usage:
 *   npm run prisma:seed
 */

import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create sample movies
  const movie1 = await prisma.movie.upsert({
    where: { externalId: 'tmdb-12345' },
    update: {},
    create: {
      title: 'The Matrix',
      description: 'A computer hacker learns about the true nature of reality.',
      releaseDate: new Date('1999-03-31'),
      duration: 136,
      genre: ['Action', 'Sci-Fi'] as Prisma.InputJsonValue,
      rating: 8.7,
      posterUrl: 'https://example.com/posters/matrix.jpg',
      trailerUrl: 'https://example.com/trailers/matrix.mp4',
      externalId: 'tmdb-12345',
    },
  });

  const movie2 = await prisma.movie.upsert({
    where: { externalId: 'tmdb-67890' },
    update: {},
    create: {
      title: 'Inception',
      description: 'A thief who steals corporate secrets through dream-sharing technology.',
      releaseDate: new Date('2010-07-16'),
      duration: 148,
      genre: ['Action', 'Sci-Fi', 'Thriller'],
      rating: 8.8,
      posterUrl: 'https://example.com/posters/inception.jpg',
      trailerUrl: 'https://example.com/trailers/inception.mp4',
      externalId: 'tmdb-67890',
    },
  });

  console.log('✅ Movies created:', { movie1: movie1.title, movie2: movie2.title });

  // Create sample cinemas
  const cinema1 = await prisma.cinema.upsert({
    where: { id: 'cinema-1' },
    update: {},
    create: {
      id: 'cinema-1',
      name: 'Grand Cinema Downtown',
      address: '123 Main Street',
      city: 'New York',
      capacity: 500,
      facilities: ['IMAX', '3D', 'Dolby Atmos', 'Reclining Seats'] as Prisma.InputJsonValue,
    },
  });

  const cinema2 = await prisma.cinema.upsert({
    where: { id: 'cinema-2' },
    update: {},
    create: {
      id: 'cinema-2',
      name: 'MegaPlex Mall',
      address: '456 Shopping Boulevard',
      city: 'Los Angeles',
      capacity: 300,
      facilities: ['3D', 'Dolby Atmos', 'Snack Bar'],
    },
  });

  console.log('✅ Cinemas created:', { cinema1: cinema1.name, cinema2: cinema2.name });

  // Create sample schedules
  const schedule1 = await prisma.schedule.create({
    data: {
      movieId: movie1.id,
      cinemaId: cinema1.id,
      showTime: new Date('2024-12-25T14:00:00Z'),
      availableSeats: 450,
      price: 12.99,
      language: 'English',
      format: 'IMAX',
    },
  });

  const schedule2 = await prisma.schedule.create({
    data: {
      movieId: movie2.id,
      cinemaId: cinema1.id,
      showTime: new Date('2024-12-25T17:00:00Z'),
      availableSeats: 480,
      price: 14.99,
      language: 'English',
      format: '3D',
    },
  });

  const schedule3 = await prisma.schedule.create({
    data: {
      movieId: movie1.id,
      cinemaId: cinema2.id,
      showTime: new Date('2024-12-25T15:30:00Z'),
      availableSeats: 280,
      price: 11.99,
      language: 'English',
      format: '2D',
    },
  });

  console.log('✅ Schedules created:', { count: 3 });

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

