import User from "../models/user.js";

const onlineUsers = new Map();

export const getReceiverSocketId = (userId) => {
  const sockets = onlineUsers.get(userId?.toString());
  return sockets ? Array.from(sockets).pop() : undefined;
};

export const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("Socket Connected:", socket.id);

    socket.on("addUser", async (userId) => {
      if (!userId) return;

      const normalizedUserId = userId.toString();
      const userSockets = onlineUsers.get(normalizedUserId) ?? new Set();
      const wasOnline = userSockets.size > 0;

      userSockets.add(socket.id);
      onlineUsers.set(normalizedUserId, userSockets);
      socket.data.userId = normalizedUserId;

      try {
        await User.findByIdAndUpdate(normalizedUserId, {
          $set: { isOnline: true },
        });
      } catch (error) {
        console.error("Failed to update user online status:", error);
      }

      io.emit("onlineUsers", [...onlineUsers.keys()]);
      if (!wasOnline) {
        io.emit("userStatusChanged", {
          userId: normalizedUserId,
          isOnline: true,
          lastSeen: null,
        });
      }
    });

    socket.on("typing", ({ receiverId, conversationId }) => {
      const receiverSocketId = getReceiverSocketId(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("typing", { conversationId });
      }
    });

    socket.on("stopTyping", ({ receiverId, conversationId }) => {
      const receiverSocketId = getReceiverSocketId(receiverId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("stopTyping", { conversationId });
      }
    });

    socket.on("disconnect", async () => {
      const userId = socket.data.userId;
      if (!userId) return;

      const userSockets = onlineUsers.get(userId);
      if (!userSockets?.has(socket.id)) return;

      userSockets.delete(socket.id);

      if (userSockets.size > 0) {
        io.emit("onlineUsers", [...onlineUsers.keys()]);
        return;
      }

      onlineUsers.delete(userId);
      const lastSeen = new Date();

      try {
        await User.findByIdAndUpdate(userId, {
          $set: {
            isOnline: false,
            lastSeen,
          },
        });
      } catch (error) {
        console.error("Failed to update user last seen:", error);
      }

      io.emit("onlineUsers", [...onlineUsers.keys()]);
      io.emit("userStatusChanged", {
        userId,
        isOnline: false,
        lastSeen,
      });
      console.log("User Disconnected:", socket.id);
    });
  });
};