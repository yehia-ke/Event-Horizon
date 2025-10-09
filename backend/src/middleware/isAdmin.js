export function isAdmin(req, res, next) {
  const user = req.user;
  if (!user || user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
  return next();
}
