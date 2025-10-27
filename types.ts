import { Document, Types } from 'mongoose'

export interface UserProps extends Document {
    email: string;
    password: string;
    name?: string;
    avatar?: string;
    created?: Date;
}

export interface ConversationProps extends Document {
    _id: typeof Types.ObjectId;
    type: 'direct' | 'group';
    name?: string;
    participants: typeof Types.ObjectId[];
    lastMessage?: typeof Types.ObjectId;
    createdBy?: typeof Types.ObjectId;
    avatar: string;
    createdAt: Date;
    updatedAt: Date;
}
