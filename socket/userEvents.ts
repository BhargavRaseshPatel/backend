import { Socket, Server as SocketIOServer } from 'socket.io'
import User from '../modals/User';
import { generateToken } from '../utils/token';

export function registerUserEvents(io: SocketIOServer, socket: Socket) {
    socket.on("testSocket", (data) => {
        socket.emit("testSocket", { msg: "Its is working" })
    });

    socket.on("updateProfile", async (data: { name?: string, avatar?: string }) => {
        console.log("update Profile event", data);

        const userId = socket.data.userId;

        if (!userId) {
            return socket.emit('updateProfile', {
                success: false, msg: "Unauthorized"
            })
        }

        try {
            const updatedUser = await User.findByIdAndUpdate(userId, { name: data.name, avatar: data.avatar }, { new: true })

            if (!updatedUser) {
                return socket.emit("update profile ", {
                    success: false, msg: "User not found"
                })
            }

            const newToken = generateToken(updatedUser);

            socket.emit("updateProfile", {
                success: true,
                data: { token: newToken },
                msg: "Profile updated successfully"
            });
            
        } catch (error) {
            console.log("Error updating profile, ", error);
            socket.emit("update profile ", {
                success: false, msg: "Error updating profile"
            })
        }
    })
}