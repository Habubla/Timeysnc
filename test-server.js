// @ts-check
'use strict';

const express = require('express');
const fs = require('fs');

console.log('Testing Server Setup...\n');

// Test 1: Check if server files exist
console.log('Test 1: Server file structure validation');
try {
    const serverDir = './server/src';
    const routesFile = `${serverDir}/routes/conversionRoutes.js`;
    const serviceFile = `${serverDir}/services/conversionService.js`;
    const utilsFile = `${serverDir}/utils/timezone.js`;

    if (fs.existsSync(serverDir)) {
        console.log('✓ Server directory exists');
    } else {
        console.log('✗ Server directory missing');
    }

    if (fs.existsSync(routesFile)) {
        console.log('✓ Routes file exists');
    } else {
        console.log('✗ Routes file missing');
    }

    if (fs.existsSync(serviceFile)) {
        console.log('✓ Service file exists');
    } else {
        console.log('✗ Service file missing');
    }

    if (fs.existsSync(utilsFile)) {
        console.log('✓ Utils file exists');
    } else {
        console.log('✗ Utils file missing');
    }
} catch (error) {
    console.log('✗ Server file structure test failed:', error.message);
}

// Test 2: Check if required dependencies are available
console.log('\nTest 2: Dependency validation');
try {
    const luxon = require('luxon');
    console.log('✓ Luxon dependency available');

    const express = require('express');
    console.log('✓ Express dependency available');
} catch (error) {
    console.log('✗ Dependency test failed:', error.message);
}

// Test 3: Basic service functionality
console.log('\nTest 3: Basic service functionality');
try {
    const conversionService = require('./server/src/services/conversionService');

    // Test the core functions we know work from our earlier tests
    console.log('✓ Conversion service loaded successfully');

    const testResult = conversionService.convertTime('2023-07-15T14:30:00', 'America/New_York', ['Europe/London']);
    console.log('✓ Basic conversion works');
    console.log('  Source:', testResult.source.datetime, 'in', testResult.source.timezone);
    console.log('  Target time:', testResult.conversions[0].datetime, 'in', testResult.conversions[0].timezone);
} catch (error) {
    console.log('✗ Service functionality test failed:', error.message);
}

console.log('\nServer setup testing complete.');