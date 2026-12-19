/**
 * Role-based access control middleware.
 * Must be placed after `verifyToken` so `req.user` is populated.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: insufficient permissions for this resource',
      });
    }

    return next();
  };
}
