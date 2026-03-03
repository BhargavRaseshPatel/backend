import { Server as SocketIOServer, Socket } from 'socket.io'
import Conversation from '../modals/Conversation';
import Message from '../modals/Message';

export async function registerChatEvent(io: SocketIOServer, socket: Socket) {
    socket.on("getConversations", async () => {
        console.log("getConversations event")

        try {
            const userId = socket.data.userId;

            if (!userId) {
                socket.emit("getConversations", {
                    success: false,
                    msg: "Unauthorized"
                })
                return;
            }

            // find all conversations where user is a participant
            const conversations = await Conversation.find({
                participants: userId
            }).sort({ updatedAt: -1 })
                .populate({
                    path: "lastMessage",
                    select: "content senderId attachement createdAt"
                }).populate({
                    path: "participants",
                    select: "name avatar emil"
                }).lean();

            socket.emit("getConversations", {
                success: true,
                data: conversations
            })
        } catch (error: any) {
            console.log("newConversation error : ", error);
            socket.emit("newConversation", {
                success: false,
                msg: "Failed to fetch conversation"
            });

        }
    })

    socket.on("newConversation", async (data) => {

        try {
            if (data.type == 'direct') {
                // check if already exists
                const existingConversation = await Conversation.findOne({
                    type: "direct",
                    participants: { $all: data.participants, $size: 2 }
                }).populate({
                    path: "participants",
                    select: "name avatar email"
                }).lean();

                if (existingConversation) {
                    socket.emit("newConversation", {
                        success: true,
                        data: { ...existingConversation, isNew: false }
                    })
                    return
                }
            }

            // create new conversation
            const conversation = await Conversation.create({
                type: data.type,
                participants: data.participants,
                name: data.name || "", // can be empty if direct conversation 
                avatar: data.avatar || "", // same
                createdBy: socket.data.userId
            });

            // get all connected sockets
            const connectedSockets = Array.from(io.sockets.sockets.values()).filter(s => data.participants.includes(s.data.userId))

            // join this conversation by all online participants
            connectedSockets.forEach(participantsSocket => {
                participantsSocket.join(conversation._id.toString())
            });

            // send conversation data back (populated)
            const populatedConversation = await Conversation.findById(conversation._id).populate({
                path: "participants",
                select: "name avatar email"
            }).lean();

            if (!populatedConversation) {
                throw new Error("Failed to populate conversation");
            }

            // emit conversation to all participants
            io.to(conversation._id.toString()).emit("newConversation", {
                success: true,
                data: { ...populatedConversation, isNew: true }
            });


        } catch (error: any) {
            console.log("new Conversation error : ", error);
            socket.emit("newConversation", {
                success: false,
                msg: "Failed to create conversation"
            })
        }
    })

    socket.on("newMessage", async (data) => {
        console.log("newMessage event : ", data)

        try {
            const message = await Message.create({
                conversationId: data.conversationId,
                senderId: data.sender.id,
                content: data.content,
            });

            io.to(data.conversationId).emit("newMessage", {
                success: true,
                data: {
                    id: message._id,
                    content: data.content,
                    sender: {
                        id: data.sender.id,
                        name: data.sender.name,
                        avatar: data.sender.avatar
                    },
                    attachement: data.attachement,
                    createdAt: new Date().toISOString(),
                    conversationId: data.conversationId
                }
            });

            // update conversation's last message
            await Conversation.findByIdAndUpdate(data.conversationId, {
                lastMessage: message._id
            })
        } catch (error) {
            console.log("newMessage error : ", error);
            socket.emit("newMessage", {
                success: false,
                msg: "Failed to send message"
            });
        }
    })

    socket.on("getMessages", async (data) => {
        console.log("getMessage event : ", data)

        try {
            const message = await Message.find({
                conversationId: data.conversationId,
            }).sort({ createdAt: -1 })
                .populate<{ senderId: { _id: string, name: string, avatar: string } }>({
                    path: "senderId",
                    select: "name avatar"
                }).lean();

            const messageWithSender = message.map(message => ({
                ...message,
                id: message._id,
                sender: {
                    id: message.senderId._id,
                    name: message.senderId.name,
                    avatar: message.senderId.avatar,
                }
            }))

            socket.emit("getMessages", { success: true , data : messageWithSender})
        } catch (error) {
            console.log("getMessage error : ", error);
            socket.emit("getMessage", {
                success: false,
                msg: "Failed to get messages"
            });
        }
    })
}