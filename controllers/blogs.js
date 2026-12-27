const blogsRouter = require('express').Router();
const Blog = require('../models/blog');
const middleware = require('../utils/middleware');

blogsRouter.get('/', async (request, response) => {
  const blogs = await Blog.find({}).populate('user', { username: 1, name: 1 });
  response.json(blogs);
});

blogsRouter.post('/', middleware.userExtractor, async (request, response) => {
  const user = request.user;

  const blog = new Blog({ ...request.body, user: user._id });
  if (!blog.likes) {
    blog.likes = 0;
  }
  const savedBlog = await blog.save();
  user.blogs = user.blogs.concat(savedBlog._id);
  await user.save();
  response.status(201).json(savedBlog);
});

blogsRouter.put('/:id', middleware.userExtractor, async (request, response) => {
  const user = request.user;
  const blog = await Blog.findById(request.params.id);
  if (!blog) {
    return response.status(404).end();
  }
  if (blog.user.toString() !== user._id.toString()) {
    return response.status(400).json({ error: 'UserID is missing or invalid' });
  }
  Object.assign(blog, request.body);
  const updatedBlog = await blog.save();
  response.json(updatedBlog);
});

blogsRouter.delete(
  '/:id',
  middleware.userExtractor,
  async (request, response) => {
    const blogToDelete = await Blog.findById(request.params.id);
    if (!blogToDelete) {
      return response.status(404).end();
    }
    if (blogToDelete.user.toString() !== request.user._id.toString()) {
      return response
        .status(400)
        .json({ error: 'UserID is missing or invalid' });
    }
    await Blog.findByIdAndDelete(request.params.id);
    return response.status(204).end();
  },
);

module.exports = blogsRouter;
