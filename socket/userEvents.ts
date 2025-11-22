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
    });

    socket.on("getContacts", async () => {
        try {
            const currentUserId = socket.data.userId;
            console.log("Current User", currentUserId)

            if (!currentUserId) {
                socket.emit("getContacts", {
                    success: false,
                    msg: "Unauthorized"
                });
                return;
            }

            const user = await User.find(
                { id: { $ne: currentUserId } },
                { password: 0 } // exlude password field
            ).lean() // will fetch js object

            const contacts = user.map((user) => ({
                id : user._id.toString(),
                name : user.name,
                email  : user.email,
                avatar : user.avatar || ""
            }))

            socket.emit("getContacts" , {
                success : true,
                data : contacts
            })

        } catch (error) {
            console.log("getContact error", error);
            socket.emit("getContacts", {
                success: false,
                msg: "Failed to fetch contacts"
            })
        }
    })
}