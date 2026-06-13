"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const BACKEND_URL = 'http://localhost:5000/api';
// Simple helper to register a new user
const registerUser = async (username, email) => {
    try {
        const res = await axios_1.default.post(`${BACKEND_URL}/auth/register`, {
            username,
            email,
            password: 'Password123!',
            role: 'customer',
        });
        return res.data.token;
    }
    catch (error) {
        // If user already exists, try logging in instead
        if (error.response?.status === 400) {
            const loginRes = await axios_1.default.post(`${BACKEND_URL}/auth/login`, {
                email,
                password: 'Password123!',
            });
            return loginRes.data.token;
        }
        throw error;
    }
};
const runConcurrencyTest = async () => {
    console.log('⚡ Starting Concurrency Test Script...');
    try {
        // 1. Register and obtain tokens for two distinct users
        console.log('👥 Registering test users...');
        const token1 = await registerUser('ConcurrencyUser1', 'user1_concurrency@example.com');
        const token2 = await registerUser('ConcurrencyUser2', 'user2_concurrency@example.com');
        console.log('✅ Tokens obtained successfully.');
        // 2. Fetch the events list to pick a target seat
        console.log('📅 Fetching events...');
        const eventsRes = await axios_1.default.get(`${BACKEND_URL}/events`);
        const targetEvent = eventsRes.data[0]; // Milan vs Inter Derby
        if (!targetEvent) {
            throw new Error('No events found in database. Run npm run seed first!');
        }
        // 3. Fetch seats list for the target event
        console.log(`💺 Fetching seats for event: ${targetEvent.title}...`);
        const seatsRes = await axios_1.default.get(`${BACKEND_URL}/events/${targetEvent.id}/seats`);
        // Find the first seat that is AVAILABLE
        const targetSeat = seatsRes.data.find((s) => s.status === 'AVAILABLE');
        if (!targetSeat) {
            throw new Error('No available seats found to test concurrency!');
        }
        console.log(`🎯 Target Seat identified: Row ${targetSeat.row_label}, Seat ${targetSeat.seat_number} (ID: ${targetSeat.id})`);
        // 4. Send concurrent lock requests at the exact same time
        console.log('🔥 Sending concurrent lock requests in parallel (Promise.all)...');
        const request1 = axios_1.default.post(`${BACKEND_URL}/seats/${targetSeat.id}/lock`, {}, { headers: { Authorization: `Bearer ${token1}` } });
        const request2 = axios_1.default.post(`${BACKEND_URL}/seats/${targetSeat.id}/lock`, {}, { headers: { Authorization: `Bearer ${token2}` } });
        // Run both requests concurrently
        const results = await Promise.allSettled([request1, request2]);
        // 5. Evaluate the results
        let successCount = 0;
        let conflictCount = 0;
        results.forEach((res, idx) => {
            const userLabel = `User #${idx + 1}`;
            if (res.status === 'fulfilled') {
                successCount++;
                console.log(`✅ ${userLabel}: Success! Seat lock acquired.`, res.value.data.message);
            }
            else {
                conflictCount++;
                const status = res.reason.response?.status;
                const msg = res.reason.response?.data?.message || res.reason.message;
                console.log(`❌ ${userLabel}: Failed (HTTP ${status}):`, msg);
            }
        });
        console.log('\n📊 Concurrency Summary:');
        console.log(`   - Successful locks: ${successCount}`);
        console.log(`   - Rejected locks: ${conflictCount}`);
        // Verification check: Only one lock should ever succeed!
        if (successCount === 1 && conflictCount === 1) {
            console.log('🏆 TEST PASSED: Concurrency prevention verified. Write-write conflict blocked.');
        }
        else {
            console.error('⚠️ TEST FAILED: Race condition occurred or backend logic mismatch.');
        }
        // Clean up: Release the locked seat
        console.log('\n🧹 Cleaning up test lock...');
        try {
            await axios_1.default.post(`${BACKEND_URL}/seats/${targetSeat.id}/release`, {}, { headers: { Authorization: `Bearer ${token1}` } });
            await axios_1.default.post(`${BACKEND_URL}/seats/${targetSeat.id}/release`, {}, { headers: { Authorization: `Bearer ${token2}` } });
            console.log('✅ Clean up complete.');
        }
        catch {
            // Ignore cleanup failures
        }
    }
    catch (error) {
        console.error('❌ Error during concurrency test:', error.message);
    }
};
runConcurrencyTest();
