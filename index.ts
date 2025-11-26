import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import fs from 'fs';
import path from 'path';
import { StreamChat } from 'stream-chat';


// REPLACE THESE WITH YOUR GETSTREAM DASHBOARD KEYS
const STREAM_API_KEY = 'na4hbju3hv9g';
const STREAM_API_SECRET = 'v7jpq6nvtm98uc67qxpvvq826dt5jj2eara7swbqjac34cjxw8e8x4as2hghkeab';

const serverClient = StreamChat.getInstance(STREAM_API_KEY, STREAM_API_SECRET);
const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'users.json');

app.use(cors());
app.use(bodyParser.json());

// Helper to read/write local JSON
const getLocalUsers = () => {
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
};

const saveLocalUser = (users: any) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(users, null, 2));
};
app.get('/users', (req, res) => {
  const users = getLocalUsers();
  // Convert object { "alice": {...}, "bob": {...} } to array [ {...}, {...} ]
  const userList = Object.values(users);
  
  // Optional: Remove the requested user from the list if you send ?me=username
  const me = req.query.me;
  const filtered = me 
    ? userList.filter((u: any) => u.id !== me) 
    : userList;

  res.json(filtered);
});
app.get('/', (req, res) => {
  res.send(`Backend is working on port ${PORT}`);
});
app.post('/login', async (req, res) => {
  try {
    const { username } = req.body;
    if (!username) return res.status(400).json({ message: 'Username required' });

    let users = getLocalUsers();
    
    // 1. Check if user exists locally
    if (!users[username]) {
      // 2. If not, create in GetStream and Local JSON
      await serverClient.upsertUser({
        id: username,
        name: username,
        image: `https://getstream.io/random_png/?name=${username}`, // random avatar
      });

      users[username] = {
        id: username,
        name: username,
        created_at: new Date().toISOString(),
      };
      saveLocalUser(users);
    }

    // 3. Generate Token for Frontend
    const token = serverClient.createToken(username);

    return res.json({
      token,
      user: users[username],
      apiKey: STREAM_API_KEY
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// '0.0.0.0' allows access from local network (like your Emulator)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend running on http://0.0.0.0:${PORT}`);
});