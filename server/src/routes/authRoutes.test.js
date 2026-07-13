// @ts-check
'use strict';

const request = require('supertest');
const { app } = require('../../src/index');

describe('authRoutes', () => {
  describe('POST /api/auth/signup', () => {
    test('should sanitize name input and reject HTML tags', async () => {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({
          name: '<script>alert("xss")</script>John Doe',
          email: 'test@example.com',
          password: 'password123'
        })
        .expect(201);

      // The name should be sanitized and not contain HTML
      expect(response.body.user.name).toBe('John Doe');
    });

    test('should reject empty name', async () => {
      await request(app)
        .post('/api/auth/signup')
        .send({
          name: '',
          email: 'test@example.com',
          password: 'password123'
        })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    test('should return generic error for non-existent user (enumeration protection)', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        })
        .expect(401);

      // Should return generic error message
      expect(response.body.error.message).toBe('Invalid email or password');
    });

    test('should return generic error for invalid password (enumeration protection)', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'existing@example.com',
          password: 'wrongpassword'
        })
        .expect(401);

      // Should return generic error message
      expect(response.body.error.message).toBe('Invalid email or password');
    });
  });
});