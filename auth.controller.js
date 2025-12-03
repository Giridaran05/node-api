const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || process.env.SECRET || 'dev-secret';

function looksLikeBcryptHash(s) {
  return typeof s === 'string' && /^\$2[aby]\$/.test(s);
}

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = new User({ name, email, role: role || 'user', passwordHash });
    await user.save();

    const safe = { id: String(user._id), name: user.name, email: user.email, role: user.role };
    return res.status(201).json({ user: safe });
  } catch (err) {
    console.error('auth.register error', err);
    return res.status(500).json({ error: 'Server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await User.findOne({ email }).lean();
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const stored = user.passwordHash || user.password || user.hash || user.pw;
    let ok = false;

    if (stored && looksLikeBcryptHash(stored)) {
      ok = await bcrypt.compare(password, stored);
    } else if (stored) {
      ok = (password === stored);
    }

    if (!ok) {
      console.log('DEBUG: failed login for', email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const payload = { id: String(user._id), role: user.role || 'user', email: user.email };
    const token = jwt.sign(payload, SECRET, { expiresIn: '7d' });

    const safeUser = { id: String(user._id), name: user.name || user.email, email: user.email, role: user.role || 'user' };
    return res.json({ user: safeUser, token });
  } catch (err) {
    console.error('auth.login error', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'Server error' });
  }
};

exports.me = async (req, res) => {
  try {
  
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const u = await User.findById(req.user.id).lean();
    if (!u) return res.status(404).json({ error: 'Not found' });
    return res.json({ id: String(u._id), name: u.name, email: u.email, role: u.role });
  } catch (err) {
    console.error('auth.me error', err);
    return res.status(500).json({ error: 'Server error' });
  }
};
