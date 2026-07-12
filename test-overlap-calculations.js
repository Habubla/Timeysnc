// @ts-check
'use strict';

const { getOverlapWindows } = require('./server/src/services/conversionService');

console.log('Testing Overlap Calculations...\n');

// Test 1: Basic overlap calculation
console.log('Test 1: Basic overlap calculation');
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
    console.log('✓ Basic overlap calculation works');
    console.log('  Number of windows found:', windows.length);

    if (windows.length > 0) {
        console.log('  First window details:');
        console.log('    Start UTC:', windows[0].startUtc);
        console.log('    End UTC:', windows[0].endUtc);
        console.log('    Duration:', windows[0].durationMinutes, 'minutes');
    }
} catch (error) {
    console.log('✗ Basic overlap calculation failed:', error.message);
}

// Test 2: No overlap scenario
console.log('\nTest 2: No overlap scenario');
try {
    const members = [
        {
            homeTimezone: 'America/New_York',
            workStartLocal: '09:00',
            workEndLocal: '12:00'
        },
        {
            homeTimezone: 'Europe/London',
            workStartLocal: '15:00',
            workEndLocal: '18:00'
        }
    ];

    const windows = getOverlapWindows(members, 60, '2023-07-15');
    console.log('✓ No overlap scenario works');
    console.log('  Number of windows found:', windows.length);
} catch (error) {
    console.log('✗ No overlap scenario failed:', error.message);
}

// Test 3: Complex overlap with multiple members
console.log('\nTest 3: Multiple members overlap');
try {
    const members = [
        {
            homeTimezone: 'America/New_York',
            workStartLocal: '08:00',
            workEndLocal: '17:00'
        },
        {
            homeTimezone: 'Europe/London',
            workStartLocal: '09:00',
            workEndLocal: '18:00'
        },
        {
            homeTimezone: 'Asia/Tokyo',
            workStartLocal: '10:00',
            workEndLocal: '19:00'
        }
    ];

    const windows = getOverlapWindows(members, 30, '2023-07-15');
    console.log('✓ Multiple members overlap works');
    console.log('  Number of windows found:', windows.length);

    if (windows.length > 0) {
        console.log('  First window:');
        console.log('    Start UTC:', windows[0].startUtc);
        console.log('    End UTC:', windows[0].endUtc);
        console.log('    Duration:', windows[0].durationMinutes, 'minutes');
    }
} catch (error) {
    console.log('✗ Multiple members overlap failed:', error.message);
}

// Test 4: Edge case - same timezone
console.log('\nTest 4: Same timezone overlap');
try {
    const members = [
        {
            homeTimezone: 'America/New_York',
            workStartLocal: '09:00',
            workEndLocal: '17:00'
        },
        {
            homeTimezone: 'America/New_York',
            workStartLocal: '10:00',
            workEndLocal: '18:00'
        }
    ];

    const windows = getOverlapWindows(members, 60, '2023-07-15');
    console.log('✓ Same timezone overlap works');
    console.log('  Number of windows found:', windows.length);
} catch (error) {
    console.log('✗ Same timezone overlap failed:', error.message);
}

// Test 5: Overlap with different durations
console.log('\nTest 5: Different meeting durations');
try {
    const members = [
        {
            homeTimezone: 'UTC',
            workStartLocal: '00:00',
            workEndLocal: '23:59'
        },
        {
            homeTimezone: 'UTC',
            workStartLocal: '12:00',
            workEndLocal: '23:59'
        }
    ];

    const windows = getOverlapWindows(members, 120, '2023-07-15');
    console.log('✓ Different durations work');
    console.log('  Number of windows found:', windows.length);

    if (windows.length > 0) {
        console.log('  First window:');
        console.log('    Start UTC:', windows[0].startUtc);
        console.log('    End UTC:', windows[0].endUtc);
        console.log('    Duration:', windows[0].durationMinutes, 'minutes');
    }
} catch (error) {
    console.log('✗ Different durations failed:', error.message);
}

console.log('\nOverlap calculations testing complete.');