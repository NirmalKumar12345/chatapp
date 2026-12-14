const DESKTOP_NOTIFICATIONS_DISABLED_KEY =
  "chatapp.desktopNotificationsDisabled";

export const areDesktopNotificationsDisabled = () =>
  window.localStorage.getItem(DESKTOP_NOTIFICATIONS_DISABLED_KEY) === "true";

export const setDesktopNotificationsDisabled = (disabled: boolean) => {
  if (disabled) {
    window.localStorage.setItem(DESKTOP_NOTIFICATIONS_DISABLED_KEY, "true");
  } else {
    window.localStorage.removeItem(DESKTOP_NOTIFICATIONS_DISABLED_KEY);
  }
};
