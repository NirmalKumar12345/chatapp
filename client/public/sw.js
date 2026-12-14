
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {};

  try {
    data = event.data.json();
  } catch {
    data = {
      title: "MERN ChatApp",
      body: event.data.text(),
    };
  }

  const title = data.title || "New message";

  const options = {
    body: data.body || "You have a new message",
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    data: {
      url: data.url || "/",
      conversationId: data.conversationId || null,
    },
    tag: data.notificationId
      ? `notification-${data.notificationId}`
      : undefined,
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const { url = "/", conversationId } =
    event.notification.data || {};

  let targetUrl = new URL(url || "/", self.location.origin);

  // Older notifications may contain the app root. Send those to the
  // protected chat route instead of the public login redirect.
  if (targetUrl.pathname === "/") {
    targetUrl = new URL("/chat", self.location.origin);
  }

  if (conversationId) {
    targetUrl.searchParams.set("conversationId", conversationId);
  }

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then(async (clientList) => {
      const existingClient = clientList.find(
        (client) =>
          new URL(client.url).origin === self.location.origin
      );

      if (existingClient) {
        const navigatedClient = await existingClient.navigate(
          targetUrl.href
        );

        return (navigatedClient || existingClient).focus();
      }

      return clients.openWindow(targetUrl.href);
    })
  );
});


