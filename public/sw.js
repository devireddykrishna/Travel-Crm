/* FleetCRM Lead Booking Alarm Service Worker */
const SW_VERSION = 'fleetcrm-lead-alarm-sw-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || '';
  const data = (event.notification && event.notification.data) || {};
  event.notification.close();

  const messageType =
    action === 'cancel_all'
      ? 'LEAD_ALARM_CANCEL_ALL'
      : action === 'stop'
        ? 'LEAD_ALARM_STOP'
        : 'LEAD_ALARM_OPEN';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      clientsList.forEach((client) => {
        try {
          client.postMessage({
            type: messageType,
            leadId: data.leadId || '',
            offsetMinutes: typeof data.offsetMinutes === 'number' ? data.offsetMinutes : -1,
            slotKey: data.slotKey || ''
          });
        } catch (_) {}
      });
      if (action === 'stop' || action === 'cancel_all') {
        return;
      }
      if (clientsList.length > 0 && typeof clientsList[0].focus === 'function') {
        return clientsList[0].focus();
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('./');
      }
    })
  );
});
