// @ts-check
'use strict';

const { authenticateUser } = require('./userService');

// Mock Prisma client
jest.mock('@prisma/client', () => {
  const mockPrismaClient = {
    user: {
      findUnique: jest.fn(),
    },
  };

  return {
    PrismaClient: jest.fn(() => mockPrismaClient),
    Prisma: {
      PrismaClientKnownRequestError: class extends Error {
        constructor(code, meta) {
          super();
          this.code = code;
          this.meta = meta;
        }
      },
      PrismaClientValidationError: class extends Error {},
    },
  };
});

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
}));

describe('authenticateUser', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should return generic error for non-existent user (user enumeration protection)', async () => {
    const mockPrisma = require('@prisma/client').PrismaClient;
    const bcrypt = require('bcryptjs');

    // Mock Prisma findUnique to return null (user not found)
    mockPrisma.mock.instances[0].user.findUnique.mockResolvedValue(null);

    // Mock bcrypt to return false for password comparison
    bcrypt.compare.mockResolvedValue(false);

    await expect(authenticateUser('nonexistent@example.com', 'password123'))
      .rejects.toThrow('Invalid email or password');
  });

  test('should return generic error for invalid password (user enumeration protection)', async () => {
    const mockPrisma = require('@prisma/client').PrismaClient;
    const bcrypt = require('bcryptjs');

    // Mock Prisma findUnique to return a user
    mockPrisma.mock.instances[0].user.findUnique.mockResolvedValue({
      id: 'test-id',
      email: 'test@example.com',
      passwordHash: '$2a$10$hash', // mocked bcrypt hash
    });

    // Mock bcrypt to return false for password comparison
    bcrypt.compare.mockResolvedValue(false);

    await expect(authenticateUser('test@example.com', 'wrongpassword'))
      .rejects.toThrow('Invalid email or password');
  });
});