const { test, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const supertest = require('supertest');
const app = require('../app');
const helper = require('./test_helper');
const Blog = require('../models/blog');
const User = require('../models/user');

const api = supertest(app);

describe('when there are initially some blog posts saved', () => {
  beforeEach(async () => {
    await User.deleteMany({});
    await Blog.deleteMany({});
    const newUser = await helper.createUser();

    for (const blog of helper.initialBlogs) {
      const blogToInsert = new Blog({ ...blog, user: newUser._id });
      const blogInserted = await blogToInsert.save();
      newUser.blogs = newUser.blogs.concat(blogInserted._id);
      await newUser.save();
    }
  });

  test('correct amount of blog posts are returned as JSON', async () => {
    const response = await api
      .get('/api/blogs')
      .expect(200)
      .expect('Content-Type', /application\/json/);
    assert.strictEqual(response.body.length, helper.initialBlogs.length);
  });

  test('unique identifier property of the blog posts is named id', async () => {
    const blogs = await helper.getBlogs();

    for (const blog of blogs) {
      assert(Object.keys(blog).includes('id'));
    }
  });

  describe('addition of a new blog post', () => {
    test('succeeds with status 201 with valid data', async () => {
      const newBlog = {
        title: 'web design fundamentals',
        url: 'https://jovianstudio.com',
        author: 'shourya gupta',
        likes: 110,
      };

      const token = await helper.generateToken();

      await api
        .post('/api/blogs')
        .set({ authorization: `Bearer ${token}` })
        .send(newBlog)
        .expect(201)
        .expect('Content-Type', /application\/json/);

      const blogsAtEnd = await helper.getBlogs();
      assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length + 1);
      const titles = blogsAtEnd.map((blog) => blog.title);
      assert(titles.includes('web design fundamentals'));
    });

    test('blog creation fails if with status code 401 if no token is provided', async () => {
      const newBlog = {
        title: 'web design fundamentals',
        url: 'https://jovianstudio.com',
        author: 'shourya gupta',
        likes: 110,
      };

      await api.post('/api/blogs').send(newBlog).expect(401);

      const blogsAtEnd = await helper.getBlogs();
      assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length);
      const titles = blogsAtEnd.map((blog) => blog.title);
      assert(!titles.includes('web design fundamentals'));
    });

    test('likes defaults to zero if unavailable', async () => {
      const newBlog = {
        title: 'web design fundamentals',
        url: 'https://jovianstudio.com',
        author: 'shourya gupta',
      };

      const token = await helper.generateToken();

      const savedBlog = await api
        .post('/api/blogs')
        .set({ authorization: `Bearer ${token}` })
        .send(newBlog)
        .expect(201)
        .expect('Content-Type', /application\/json/);

      assert.strictEqual(savedBlog.body.likes, 0);
    });

    test('blog creation fails, if either title or url is missing from the request data', async () => {
      const newBlog = {
        author: 'shourya gupta',
        likes: 110,
      };

      const token = await helper.generateToken();

      await api
        .post('/api/blogs')
        .set({ authorization: `Bearer ${token}` })
        .send(newBlog)
        .expect(400);

      const blogsAtEnd = await helper.getBlogs();
      assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length);
    });
  });

  describe('updation of a blog post', () => {
    test('succeeds with status code 200', async () => {
      const blogsAtStart = await helper.getBlogs();
      const blogToUpdate = blogsAtStart[0];
      blogToUpdate.likes = 101;

      const token = await helper.generateToken();

      const updatedBlog = await api
        .put(`/api/blogs/${blogToUpdate.id}`)
        .set({ authorization: `Bearer ${token}` })
        .send(blogToUpdate)
        .expect(200);

      assert.strictEqual(updatedBlog.body.likes, blogToUpdate.likes);
    });
  });

  describe('deletion of a blog post', () => {
    test('succeeds with status code 204 if id is valid', async () => {
      const blogsAtStart = await helper.getBlogs();
      const blogToDelete = blogsAtStart[0];

      const token = await helper.generateToken();

      await api
        .delete(`/api/blogs/${blogToDelete.id}`)
        .set({ authorization: `Bearer ${token}` })
        .expect(204);

      const blogsAtEnd = await helper.getBlogs();
      const ids = blogsAtEnd.map((blog) => blog.id);
      assert(!ids.includes(blogToDelete.id));
      assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length - 1);
    });
  });
});

describe('when there is initially one user in the db', () => {
  beforeEach(async () => {
    await User.deleteMany({});
    await helper.createUser();
  });

  test('user creation fails if username is not unique', async () => {
    const usersAtStart = await helper.getUsers();
    const newUser = {
      username: 'shourya97',
      name: 'Krishna',
      password: 'mango',
    };
    const response = await api.post('/api/users').send(newUser).expect(400);
    const usersAtEnd = await helper.getUsers();
    assert.strictEqual(usersAtEnd.length, usersAtStart.length);
    assert(response.body.error.includes('expected `username` to be unique'));
  });

  test('user creation fails if length of the username is less than 3 characters', async () => {
    const usersAtStart = await helper.getUsers();
    const newUser = {
      username: 'sh',
      name: 'Krishna',
      password: 'mango',
    };
    const response = await api.post('/api/users').send(newUser).expect(400);
    const usersAtEnd = await helper.getUsers();
    const usernames = usersAtEnd.map((user) => user.username);
    assert(!usernames.includes(newUser.username));
    assert.strictEqual(usersAtEnd.length, usersAtStart.length);
    assert(response.body.error.includes('User validation failed: username:'));
  });

  test('user creation fails if length of the password is less than 3 characters', async () => {
    const usersAtStart = await helper.getUsers();
    const newUser = {
      username: 'shourya',
      name: 'Krishna',
      password: 'ma',
    };
    const response = await api.post('/api/users').send(newUser).expect(400);
    const usersAtEnd = await helper.getUsers();
    const usernames = usersAtEnd.map((user) => user.username);
    assert(!usernames.includes(newUser.username));
    assert.strictEqual(usersAtEnd.length, usersAtStart.length);
    assert(response.body.error.includes('password should at least'));
  });

  test('user creation fails if password is not sent in the request body', async () => {
    const usersAtStart = await helper.getUsers();
    const newUser = {
      username: 'shourya',
      name: 'Krishna',
    };
    const response = await api.post('/api/users').send(newUser).expect(400);
    const usersAtEnd = await helper.getUsers();
    const usernames = usersAtEnd.map((user) => user.username);
    assert(!usernames.includes(newUser.username));
    assert.strictEqual(usersAtEnd.length, usersAtStart.length);
    assert(response.body.error.includes('password should at least'));
  });
});

after(async () => {
  await mongoose.connection.close();
});
