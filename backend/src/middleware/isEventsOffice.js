export function isEventsOffice(req, res, next) {
    if (req.user && req.user.role === "events_office") {
        next();
    }
    else {
        res.status(403).json({ message: 'Forbidden: Access requires Events Office role'});
    }
}