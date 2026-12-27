const Blog = require('../models/blog');
const User = require('../models/user');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const initialBlogs = [
  {
    title: 'the art of selling',
    url: 'https://medium.com/better-marketing/art-of-selling-the-secret-principle-that-will-make-selling-easy-for-you-fbf5b8817166',
    author: 'shourya gupta',
    likes: 220,
  },
  {
    title: 'The Psychology of Marketing',
    url: 'https://medium.com/better-marketing/the-psychology-of-marketing-8e76945c5dc7',
    author: 'Author J. Cafesin',
    likes: 1100,
  },
  {
    title: 'how to be productive',
    url: 'https://medium.com/how-to-be-productive-768109',
    author: 'Dr Shourya Gupta',
    likes: 987,
  },
];

const getBlogs = async () => {
  const blogs = await Blog.find({});
  return blogs.map((blog) => blog.toJSON());
};

const getUsers = async () => {
  const users = await User.find({});
  return users.map((u) => u.toJSON());
};

const createUser = async () => {
  const passwordHash = await bcrypt.hash('mango', 10);
  const user = new User({
    username: 'shourya97',
    name: 'Shourya',
    passwordHash,
    blogs: [],
  });
  return await user.save();
};

const generateToken = async () => {
  const user = await User.findOne({ username: 'shourya97' });
  return jwt.sign(
    { username: user.username, id: user.id },
    process.env.SECRET,
    { expiresIn: 60 * 60 },
  );
};

module.exports = {
  initialBlogs,
  getBlogs,
  getUsers,
  createUser,
  generateToken,
};
