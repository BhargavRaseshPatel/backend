const mongoose = require('mongoose')
import dotenv from 'dotenv'

dotenv.config()

export const connectDB = async (): Promise<void> => {
    try {
        await mongoose.connect(process.env.MONGO_URI)
    } catch (error) {
        console.log("mongoDB connection error", error)
        throw error;
    }
}