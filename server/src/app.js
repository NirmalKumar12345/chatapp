import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import authRoutes from './routes/authRouter.js'
import userRoutes from './routes/userRouter.js'
import conversationRoutes from './routes/conversationRouter.js'
import messageRoutes from './routes/message.router.js'
import notificationRoutes from './routes/notificationRouter.js'

const app  = express();
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';
app.use(cors({
    origin: CLIENT_URL,
    credentials: true
}));
app.use(express.json());

app.use(helmet());
app.use(morgan('dev'));
app.use(express.urlencoded({extended: true}));

app.use(cookieParser());

app.get('/api/health',(req,res)=>{
    res.status(200).json({status: "ok"});
});

app.use('/api/auth',authRoutes);
app.use('/api/users',userRoutes);
app.use('/api/conversation',conversationRoutes);
app.use('/api/messages',messageRoutes);
app.use("/api/notifications", notificationRoutes);

app.use((err,req,res,next)=>{
    console.error(err);

    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "File size exceeds the allowed limit"
                : err.message || "File upload error";
        return res.status(400).json({
            success: false,
            message,
            msg: message,
        });
    }

    const status = err.status || err.statusCode || 500;
    const message = err.message || "server error";
    res.status(status).json({
        success: false,
        message,
        msg: message,
    });
})

export default app;