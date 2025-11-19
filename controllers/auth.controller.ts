import { Response, Request } from "express"
import User from "../modals/User"
import bcrypt from "bcryptjs"
import { generateToken } from "../utils/token"

export const registerUser = async (req: Request, res: Response): Promise<void> => {
    const { email, password, name, avatar } = req.body

    try {
        let user = await User.findOne({ email })

        // check if already exist 
        if (user) {
            res.status(400).json({ success: false, msg: "User already exists" })
            return
        }

        // create new user

        user = new User({ email, password, name, avatar: avatar || "" })

        // hash password
        const salt = await bcrypt.genSalt(10)
        user.password = await bcrypt.hash(password, salt)

        const token = generateToken(user)

        await user.save();
        res.json({
            sucess: true, token
        })

    } catch (error) {
        console.log("error", error)
        res.status(500).json({ success: false, msg: "Server error" })
    }
}

export const loginUser = async (req: Request, res: Response): Promise<void> => {
    console.log("Login user")
    const { email, password } = req.body

    try {
        // find the user by email
        const user = await User.findOne({ email })

        if (!user) {
            res.status(400).json({ success: false, msg: "Invalid credentials" })
            return
        }

        const isMatch = bcrypt.compare(password, user.password)
        if (!isMatch) {
            res.status(400).json({ success: false, msg: "Password is wrong" })
            return
        }

        const token = generateToken(user)

        await user.save();
        res.json({
            sucess: true, token
        })

    } catch (error) {
        console.log("error", error)
        res.status(500).json({ success: false, msg: "Server error" })
    }
}