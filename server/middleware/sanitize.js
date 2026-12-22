// Rejects MongoDB operator injection such as {"email": {"$gt": ""}}
const hasBadKey = (v) => {
  if (Array.isArray(v)) return v.some(hasBadKey);
  if (v && typeof v === 'object') {
    return Object.keys(v).some(
      (k) => k.startsWith('$') || k.includes('.') || k === '__proto__' || hasBadKey(v[k])
    );
  }
  return false;
};

export const blockOperators = (req, res, next) => {
  if (hasBadKey(req.body) || hasBadKey(req.query) || hasBadKey(req.params)) {
    return res.status(400).json({ message: 'Invalid characters in request.' });
  }
  next();
};