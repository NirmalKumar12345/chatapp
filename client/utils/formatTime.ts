
import {
  format,
  formatDistanceToNowStrict,
  isToday,
  isYesterday,
} from "date-fns";

export const formatTime = (date: string) => {
  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) {
    return "";
  }

  const now = new Date();

  if (notificationDate > now) {
    return format(notificationDate, "MMM d, h:mm a");
  }

  if (format(notificationDate, "yyyy-MM-dd") === format(now, "yyyy-MM-dd")) {
    const minutes =
      (now.getTime() - notificationDate.getTime()) / 60000;

    if (minutes < 1) return "Just now";

    if (minutes < 60) {
      return formatDistanceToNowStrict(notificationDate, {
        addSuffix: true,
      });
    }

    return `Today, ${format(notificationDate, "h:mm a")}`;
  }

  if (isYesterday(notificationDate)) {
    return `Yesterday, ${format(notificationDate, "h:mm a")}`;
  }

  return format(notificationDate, "MMM d, h:mm a");
};
