import { socket } from "@/lib/socket";
import { useAuthStore } from "@/store/authStore";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

export const useSocket =()=>{
    const {user,setOnlineUsers} = useAuthStore();
    const queryClient = useQueryClient();
    useEffect(()=>{
     if (!user?._id) return;
     const onConnect =()=>{
     socket.emit("addUser",user._id);
     };
     const handleOnlineUsers=(users: string[])=>{
        setOnlineUsers(users)
        void queryClient.invalidateQueries({ queryKey: ["conversations"] });
     };
     socket.on("connect",onConnect);
     socket.on("onlineUsers",handleOnlineUsers);
     if (socket.connected) {
           onConnect();
         } else {
           socket.connect();
         }
     return ()=>{
        socket.off("connect",onConnect);
        socket.off("onlineUsers",handleOnlineUsers);
        socket.disconnect();
     };
    },[user,setOnlineUsers,queryClient]);
}