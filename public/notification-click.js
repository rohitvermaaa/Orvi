self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const tab = tabs.find((c) => c.url.startsWith(self.registration.scope));
      if (!tab) return self.clients.openWindow(self.registration.scope);
      await tab.focus();
      tab.postMessage("orvi-today");
    })(),
  );
});
