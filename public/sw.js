self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data;
  try {
    data = event.data.json();
  } catch {
    data = { title: "Master Chat", body: event.data.text() };
  }

  const url = data.url || "/dashboard";

  event.waitUntil(
    (async () => {
      // Skip the popup if the user is already looking at this conversation.
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const target = new URL(url, self.location.origin);
      const viewing = windows.some((client) => {
        const current = new URL(client.url);
        return client.focused && current.pathname === target.pathname && current.search === target.search;
      });
      if (viewing) return;

      await self.registration.showNotification(data.title || "Master Chat", {
        body: data.body,
        icon: "/icon.svg",
        badge: "/icon.svg",
        tag: data.tag,
        renotify: Boolean(data.tag),
        data: { url },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/dashboard", self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        await existing.focus();
        return existing.navigate(url);
      }
      return self.clients.openWindow(url);
    })(),
  );
});
