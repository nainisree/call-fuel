package com.callfuel.service;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class BookingNotificationListener {
    private final ExpoPushNotificationService notifications;

    public BookingNotificationListener(ExpoPushNotificationService notifications) {
        this.notifications = notifications;
    }

    @Async("pushNotificationExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendBookingConfirmation(BookingNotificationEvent event) {
        notifications.sendBookingConfirmation(event);
    }
}
