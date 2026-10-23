package com.yatrasetu.security;

import com.yatrasetu.exception.ApiException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

@Component
public class SlidingWindowRateLimiter {

    private final Map<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public void checkOrThrow(String bucketKey, int maxRequestsPerMinute, String friendlyMessage) {
        long nowMillis = Instant.now().toEpochMilli();
        long cutoff = nowMillis - 60_000L;

        Deque<Long> timestamps = buckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequestsPerMinute) {
                throw ApiException.tooManyRequests(friendlyMessage);
            }
            timestamps.addLast(nowMillis);
        }
    }

    public void resetAll() {
        buckets.clear();
    }
}
