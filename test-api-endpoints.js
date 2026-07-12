// @ts-check
'use strict';

const express = require('express');
const request = require('supertest');
const app = require('./server/src/index');

console.log('Testing API Endpoints...\n');

// Test 1: GET /api/convert/timezones
console.log('Test 1: GET /api/convert/timezones');
request(app)
  .get('/api/convert/timezones')
  .expect(200)
  .then(response => {
    console.log('✓ Timezone list endpoint works');
    console.log('  Total timezones:', response.body.timezones.length);
    console.log('  Sample timezones:', response.body.timezones.slice(0, 3));
  })
  .catch(err => {
    console.log('✗ Timezone list endpoint failed:', err.message);
  });

// Test 2: GET /api/convert/now/:timezone
console.log('\nTest 2: GET /api/convert/now/:timezone');
request(app)
  .get('/api/convert/now/America/New_York')
  .expect(200)
  .then(response => {
    console.log('✓ Current time endpoint works');
    console.log('  Time:', response.body.datetime);
    console.log('  Formatted:', response.body.formatted);
    console.log('  Timezone:', response.body.timezone);
  })
  .catch(err => {
    console.log('✗ Current time endpoint failed:', err.message);
  });

// Test 3: POST /api/convert with valid data
console.log('\nTest 3: POST /api/convert with valid data');
request(app)
  .post('/api/convert')
  .send({
    datetime: '2023-07-15T14:30:00',
    fromTimezone: 'America/New_York',
    toTimezones: ['Europe/London', 'Asia/Tokyo']
  })
  .expect(200)
  .then(response => {
    console.log('✓ Conversion endpoint works');
    console.log('  Source:', response.body.source.datetime, 'in', response.body.source.timezone);
    console.log('  Target times:');
    response.body.conversions.forEach(conv => {
      console.log(`    ${conv.timezone}: ${conv.datetime} (${conv.formatted})`);
    });
  })
  .catch(err => {
    console.log('✗ Conversion endpoint failed:', err.message);
  });

// Test 4: POST /api/convert with invalid data
console.log('\nTest 4: POST /api/convert with invalid data');
request(app)
  .post('/api/convert')
  .send({
    datetime: '2023-07-15T14:30:00',
    fromTimezone: 'Invalid/Timezone',
    toTimezones: ['Europe/London']
  })
  .expect(400)
  .then(response => {
    console.log('✓ Invalid timezone properly rejected');
    console.log('  Error:', response.body.error.message);
  })
  .catch(err => {
    console.log('✗ Invalid timezone rejection failed:', err.message);
  });

console.log('\nAPI endpoint testing complete.');