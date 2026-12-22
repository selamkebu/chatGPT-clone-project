import { createConversationService, getRecentConversationRows} from "../service/chatService.js";

export const createConversationController=async (req, res, next)=> {
try {
    const { question } = req.body;
    const result = await createConversationService(question);
    console.log(result);
    res.status(201).json({
        success: true,
        message: "conversation posted successfully",
        data: result,
    });
} catch (error) {
    next(error);
}
}

export const getConversationController= async (req, res)=> {
try {
    const result = await getRecentConversationRows(5);
    console.log(result);
    res.status(201).json({
        success: true,
        message: "conversation posted successfully",
        data: result,
    });
} catch (error) {
    throw error;
}
}
