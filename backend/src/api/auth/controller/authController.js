import { register, login, getUser } from "../service/authService.js";

export const registerController = async (req, res) => {
  const data = await register(req.body ?? {});
  res.status(201).json({ success: true, data });
};

export const loginController = async (req, res) => {
  const data = await login(req.body ?? {});
  res.json({ success: true, data });
};

// "who am I?", used when the page is reloaded
export const meController = async (req, res) => {
  const data = await getUser(req.userId); // set by requireAuth
  res.json({ success: true, data });
};
