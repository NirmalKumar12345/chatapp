import Notification from "../models/notification.js";
import PushSubscription from "../models/pushSubscription.js";

export const getNotifications = async(req,res,next)=>{
try{
    const page = Math.max(Number(req.query.page)|| 1,1);
    const limit =20;
    const skip = (page-1)*limit;
    const [notifications,totalNotifications,unreadCount]= await Promise.all([
        Notification.find({recipient: req.user._id})
        .populate("sender","name profilePic username")
        .populate("conversation","_id")
        .populate("message","text createdAt")
        .sort({createdAt: -1})
        .skip(skip)
        .limit(limit),
        Notification.countDocuments({
            recipient: req.user._id
        }),
        Notification.countDocuments({
            recipient: req.user._id,
            isRead: { $ne: true }
        })
    ]);
     return res.status(200).json({
        success: true,
        page,
        limit,
        totalNotifications,
        totalPages: Math.ceil(totalNotifications/limit),
        notifications,
        unreadCount
     })
}catch(error){
    next(error)
}
}
export const deleteNotification = async(req,res,next)=>{
    try{
      const notification = await Notification.findOneAndDelete({
        _id: req.params.notificationId,
        recipient: req.user._id,
      });
      if(!notification){
        return res.status(404).json({
            success: false,
            message: "Notification not found"
        })
      }
      return res.status(200).json({
        success: true,
        message: "Notification cleared successfully"
      })
    }catch(error){
        next(error)
    }
}

export const clearAllNotifications = async(req,res,next)=>{
    try{
    const result = await Notification.deleteMany({
        recipient: req.user._id
    });
    return res.status(200).json({
        success: true,
        message: "All notifications cleared successfully",
        deletedCount: result.deletedCount
    })
    }catch(error){
        next(error)
    }
}

export const clearConversationNotifications = async(req,res,next)=>{
    try{
    const result = await Notification.deleteMany({
        recipient: req.user._id,
        conversation: req.params.conversationId,
    });
    return res.status(200).json({
        success: true,
        message: "Conversation notifications cleared",
        deletedCount: result.deletedCount
    })
    }catch(error){
        next(error)
    }
}

export const getUnreadCount = async(req,res,next)=>{
    try{
        const unreadCount = await Notification.countDocuments({
            recipient: req.user._id,
            isRead: { $ne: true }
        })
        return res.status(200).json(
            {
                success: true,
                unreadCount,
            }
        )
    }
    catch(error){
    next(error)
}
}

export const markNotificationAsRead = async(req,res,next)=>{
    try{
     const notification = await Notification.findOneAndUpdate(
        {
            _id: req.params.notificationId,
            recipient: req.user._id,
        },
        {
            isRead: true
        },
        {
            new: true
        }
     );
     if(!notification){
        return res.status(404).json(
            {
                success: false,
                message: "Notification not found"
            }
        )
     }
     return res.status(200).json({
        success: true,
        message: "Notification mark as read",
        notification
     })
    }catch(error){
    next(error)
}
}

export const markAllNotificationAsRead = async(req,res,next)=>{
    try{
     await Notification.updateMany(
        {
            recipient: req.user._id,
            isRead: { $ne: true }
        },
        {isRead: true}
     )
     return res.status(200).json({
        success: true,
        message: "All notification mark as read"
     })
    }catch(error){
    next(error)
}
}

export const subscribeToPushNotifications = async(req,res,next)=>{
    try{
    const {endpoint,keys,expirationTime}=req.body;
    if(!endpoint || !keys?.p256dh || !keys?.auth){
        return res.status(400).json({
            success: false,
            message: "Invalid push subscription"
        })
    }
    const subscription = await PushSubscription.findOneAndUpdate(
        {endpoint},
        {
            user: req.user._id,
            endpoint,
            expirationTime: expirationTime || null,
            keys:{
                p256dh: keys.p256dh,
                auth: keys.auth
            }
        },
        {
            upsert: true,
            new: true,
            runValidators: true
        }
    );
    return res.status(201).json({
        success: true,
        message: "Push Subscription saved successfully",
        subscriptionId: subscription._id
    })
    }catch(error){
    next(error)
    }
}

export const unSubscribeFromPushNotifications = async(req,res,next)=>{
    try{
     const {endpoint} =req.body;
     if(!endpoint){
        return res.status(400).json({
            success: false,
            message: "Subscription endpoint is required"
        })
     }
     await PushSubscription.findOneAndDelete({
        user: req.user._id,
        endpoint
     })
     return res.status(200).json({
        success: true,
        message: "Push subscription removed successfully"
     })
    }catch(error){
        next(error)
    }
}