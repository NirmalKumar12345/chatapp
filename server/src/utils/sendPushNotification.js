import webpush from "./webPush.js";
import PushSubscription from "../models/pushSubscription.js";


export const sendPushNotificationToUser = async(userId,payload)=>{
    try{
        const subscriptions = await PushSubscription.find({
            user: userId
        });
        if(!subscriptions.length){
             console.log("No push subscriptions found for user:", userId);
             return
        }
        await Promise.all(
            subscriptions.map(async (subscription)=>{
                const pushSubscription ={
                    endpoint: subscription.endpoint,
                    expirationTime: subscription.expirationTime,
                    keys: {
                        p256dh: subscription.keys.p256dh,
                        auth: subscription.keys.auth
                    }
                }
                try {
            await webpush.sendNotification(
                pushSubscription,
                JSON.stringify(payload)
            )
            console.log("Push Notification sent:",subscription._id.toString());
        }catch(error){
            console.error("Push delivery failed:",error.statusCode || error);
            if (error.statusCode === 404 || error.statusCode === 410) {
    try {
        await PushSubscription.findByIdAndDelete(subscription._id);

        console.log(
            "Expired push subscription removed:",
            subscription._id.toString()
        );
    } catch (deleteError) {
        console.error("Failed to remove expired subscription:", deleteError);
    }
}
        }
            })
        );
        
        
    }catch (error) {
    console.error("Push notification service error:", error);
  }
}