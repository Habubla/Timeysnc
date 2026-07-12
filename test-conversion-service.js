// @ts-check
'use strict';

const { convertTime, getCurrentTimeInZone, getOverlapWindows } = require('./server/src/services/conversionService');
const { getAllTimezones } = require('./server/src/utils/timezone');

console.log('Testing Time Conversion Service...\n');

// Test 1: Basic time conversion functionality
console.log('Test 1: Basic time conversion');
try {
    const result = convertTime('2023-07-15T14:30:00', 'America/New_York', ['Europe/London', 'Asia/Tokyo']);
    console.log('✓ Basic conversion works');
    console.log('  Source:', result.source.datetime, 'in', result.source.timezone);
    console.log('  Target times:');
    result.conversions.forEach(conv => {
        console.log(`    ${conv.timezone}: ${conv.datetime} (${conv.formatted})`);
    });
} catch (error) {
    console.log('✗ Basic conversion failed:', error.message);
}

// Test 2: Conversion with multiple timezones
console.log('\nTest 2: Multiple timezone conversion');
try {
    const result = convertTime('2023-07-15T09:00:00', 'UTC', ['America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney']);
    console.log('✓ Multiple timezone conversion works');
    console.log('  Source:', result.source.datetime, 'in', result.source.timezone);
    console.log('  Target times:');
    result.conversions.forEach(conv => {
        console.log(`    ${conv.timezone}: ${conv.datetime} (${conv.formatted})`);
    });
} catch (error) {
    console.log('✗ Multiple timezone conversion failed:', error.message);
}

// Test 3: Current time in specific timezone
console.log('\nTest 3: Current time in timezone');
try {
    const result = getCurrentTimeInZone('America/New_York');
    console.log('✓ Current time in timezone works');
    console.log('  Time:', result.datetime);
    console.log('  Formatted:', result.formatted);
    console.log('  Timezone:', result.timezone);
} catch (error) {
    console.log('✗ Current time in timezone failed:', error.message);
}

// Test 4: Overlap windows calculation
console.log('\nTest 4: Overlap windows calculation');
try {
    const members = [
        {
            homeTimezone: 'America/New_York',
            workStartLocal: '09:00',
            workEndLocal: '17:00'
        },
        {
            homeTimezone: 'Europe/London',
            workStartLocal: '09:00',
            workEndLocal: '17:00'
        }
    ];

    const windows = getOverlapWindows(members, 60, '2023-07-15');
    console.log('✓ Overlap windows calculation works');
    console.log('  Number of windows found:', windows.length);
    if (windows.length > 0) {
        console.log('  First window:');
        console.log('    Start UTC:', windows[0].startUtc);
        console.log('    End UTC:', windows[0].endUtc);
        console.log('    Duration:', windows[0].durationMinutes, 'minutes');
    }
} catch (error) {
    console.log('✗ Overlap windows calculation failed:', error.message);
}

// Test 5: Edge case - overnight shifts
console.log('\nTest 5: Overnight shift handling');
try {
    const members = [
        {
            homeTimezone: 'America/New_York',
            workStartLocal: '22:00',
            workEndLocal: '06:00'
        },
        {
            homeTimezone: 'Europe/London',
            workStartLocal: '22:00',
            workEndLocal: '06:00'
        }
    ];

    const windows = getOverlapWindows(members, 60, '2023-07-15');
    console.log('✓ Overnight shift handling works');
    console.log('  Number of windows found:', windows.length);
} catch (error) {
    console.log('✗ Overnight shift handling failed:', error.message);
}

// Test 6: Invalid timezone handling
console.log('\nTest 6: Invalid timezone handling');
try {
    convertTime('2023-07-15T14:30:00', 'Invalid/Timezone', ['America/New_York']);
    console.log('✗ Invalid timezone should have been rejected');
} catch (error) {
    console.log('✓ Invalid timezone properly rejected:', error.message);
}

// Test 7: Timezone list
console.log('\nTest 7: Timezone list retrieval');
try {
    const timezones = getAllTimezones();
    console.log('✓ Timezone list works');
    console.log('  Total timezones:', timezones.length);
    console.log('  Sample timezones:', timezones.slice(0, 5));
} catch (error) {
    console.log('✗ Timezone list retrieval failed:', error.message);
}

// Test 8: Boundary conditions
console.log('\nTest 8: Boundary conditions');
try {
    // Test with minimum duration
    const members = [
        {
            homeTimezone: 'UTC',
            workStartLocal: '00:00',
            workEndLocal: '23:59'
        },
        {
            homeTimezone: 'UTC',
            workStartLocal: '00:00',
            workEndLocal: '23:59'
        }
    ];

    const windows = getOverlapWindows(members, 1, '2023-07-15');
    console.log('✓ Boundary conditions work');
    console.log('  Found windows with minimum duration:', windows.length);
} catch (error) {
    console.log('✗ Boundary conditions failed:', error.message);
}

console.log('\nTesting complete.');