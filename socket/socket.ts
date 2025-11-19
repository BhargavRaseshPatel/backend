import { Server as SocketIOServer, Socket } from 'socket.io'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import { registerUser } from '../controllers/auth.controller';
import { registerUserEvents } from './userEvents';

dotenv.config()

export function initializeSocket(server: any): SocketIOServer {
    const io = new SocketIOServer(server, {
        cors: {
            origin: "*"
        }
    });

    // authentication

    io.use((socket: Socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error("Authentication error : no token provided"))
        }

        jwt.verify(token, process.env.JWT_SECRET as string, (err: any, decoded: any) => {
            if (err) {
                return next(new Error("Authentication Error: Invalid token"))
            }

            let userData = decoded.user;
            socket.data = userData;
            socket.data.userId = userData.id
            next()
        })
    })

    // when socket connects, register events for pacific user
    io.on('connection', async (socket: Socket) => {
        const userId = socket.data.userId
        console.log("user connectd")

        // register events
        registerUserEvents(io, socket)

        socket.on('disconnect', () => {
            console.log("user disconnected : ")
        })
    })
    return io
}