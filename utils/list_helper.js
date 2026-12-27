const _ = require('lodash');
const dummy = (blogs) => {
  return 1;
};

const totalLikes = (blogs) => {
  const reducer = (sum, item) => {
    return sum + item.likes;
  };
  return blogs.reduce(reducer, 0);
};

const favoriteBlog = (blogs) => {
  const reducer = (a, b) => {
    return Math.max(a.likes, b.likes) === a.likes ? a : b;
  };
  return blogs.length === 0 ? null : blogs.reduce(reducer);
};

const mostBlogs = (blogs) => {
  if (blogs.length === 0) return null;
  const filtered = blogs.map((blog) => {
    const totalBlogs = blogs.filter(
      (item) => item.author === blog.author,
    ).length;
    return { author: blog.author, blogs: totalBlogs };
  });
  const reducer = (a, b) => {
    return Math.max(a.blogs, b.blogs) === a.blogs ? a : b;
  };
  return filtered.reduce(reducer);
};

const mostLikes = (blogs) => {
  if (blogs.length === 0) return null;
  const likesSum = blogs.map((blog) => {
    const sum = blogs.reduce((a, item) => {
      return item.author === blog.author ? a + item.likes : a;
    }, 0);
    return { author: blog.author, likes: sum };
  });
  const reducer = (a, b) => {
    return Math.max(a.likes, b.likes) === a.likes ? a : b;
  };
  return likesSum.reduce(reducer);
};

module.exports = { dummy, totalLikes, favoriteBlog, mostBlogs, mostLikes };
