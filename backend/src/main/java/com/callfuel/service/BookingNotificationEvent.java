package com.callfuel.service;

public record BookingNotificationEvent(Long userId, Long bookingId, String stationName, String service) {}
